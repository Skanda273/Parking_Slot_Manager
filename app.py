import json
import os
from datetime import datetime, timedelta
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)
DATA_FILE = 'parking.json'

def load_data():
    if not os.path.exists(DATA_FILE) or os.path.getsize(DATA_FILE) == 0:
        return {"error": "JSON file is empty or missing. Please initialize or reset the parking system."}
    try:
        with open(DATA_FILE, 'r') as f:
            return json.load(f)
    except json.JSONDecodeError:
        return {"error": "JSON file is corrupted. Please repair it."}

def save_data(data):
    with open(DATA_FILE, 'w') as f:
        json.dump(data, f, indent=2)

def cancel_expired_bookings(data):
    now = datetime.now()
    changed = False
    for booking in list(data.get('bookings', [])):
        b_time = datetime.fromisoformat(booking['booking_time'])
        if now - b_time > timedelta(minutes=30):
            # Free up the slot
            for slot in data['slots']:
                if slot['slot_no'] == booking['slot_no'] and slot['status'] == 'Reserved':
                    slot['status'] = 'Free'
                    slot['vehicle'] = None
                    slot['time_in'] = None
                    slot['ticket_id'] = None
                    slot['booking_time'] = None
            data['bookings'].remove(booking)
            changed = True
    if changed:
        save_data(data)
    return data

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/data')
def get_data():
    data = load_data()
    if "error" in data:
        return jsonify(data), 500
    
    data = cancel_expired_bookings(data)
    
    total_slots = len(data.get('slots', []))
    occupied_slots = len([s for s in data.get('slots', []) if s['status'] in ['Occupied', 'Reserved']])
    available_slots = total_slots - occupied_slots
    
    # Calculate today's revenue
    today_str = datetime.now().strftime("%Y-%m-%d")
    revenue = sum(log['amount'] for log in data.get('revenue_logs', []) if log['date'] == today_str)
    
    active_vehicles = len([s for s in data.get('slots', []) if s['status'] == 'Occupied'])
    
    floors = {}
    for s in data.get('slots', []):
        f = s['floor']
        if f not in floors:
            floors[f] = {'total': 0, 'free': 0, 'occupied': 0}
        floors[f]['total'] += 1
        if s['status'] == 'Free':
            floors[f]['free'] += 1
        else:
            floors[f]['occupied'] += 1
            
    summary = {
        "total_slots": total_slots,
        "available_slots": available_slots,
        "occupied_slots": occupied_slots,
        "today_revenue": revenue,
        "active_vehicles": active_vehicles,
        "floors": floors,
        "slots": data.get('slots', []),
        "vehicles": data.get('vehicles', [])
    }
    return jsonify(summary)

@app.route('/api/entry', methods=['POST'])
def entry():
    req = request.json
    veh_no = req.get('vehicle_number', '').strip().upper()
    veh_type = req.get('vehicle_type', 'Regular')
    is_vip_disabled = req.get('priority', False)
    email = req.get('email', '').strip()
    
    data = load_data()
    if "error" in data:
         return jsonify({"error": "System not initialized."}), 500

    data = cancel_expired_bookings(data)
    
    if not veh_no:
        return jsonify({"error": "Vehicle number is required."}), 400
        
    for s in data['slots']:
        if s['status'] in ['Occupied', 'Reserved'] and s['vehicle'] == veh_no:
            return jsonify({"error": "Vehicle already parked or booked!"}), 400

    best_slot = None
    for slot in data['slots']:
        if slot['status'] == 'Free':
            # Type matching
            if slot.get('allowed_type') not in ['Both', veh_type, None]:
                continue
                
            if is_vip_disabled == 'VIP' and slot['category'] == 'VIP':
                best_slot = slot; break
            if is_vip_disabled == 'Disabled' and slot['category'] == 'Disabled':
                best_slot = slot; break
            if veh_type == 'EV' and slot['category'] == 'EV':
                best_slot = slot; break
    
    if not best_slot:
        for slot in data['slots']:
            if slot['status'] == 'Free':
                if slot.get('allowed_type') in ['Both', veh_type, None]:
                    if slot['category'] not in ['VIP', 'Disabled', 'EV']:
                        best_slot = slot
                        break

    if not best_slot:
        return jsonify({"error": "Parking Full! No suitable slots available."}), 400
        
    now = datetime.now()
    best_slot['status'] = 'Occupied'
    best_slot['vehicle'] = veh_no
    best_slot['vehicle_type'] = veh_type
    best_slot['time_in'] = now.isoformat()
    best_slot['email'] = email
    best_slot['ticket_id'] = f"TKT-{best_slot['slot_no']}-{now.strftime('%H%M%S')}"
    
    vehicles = data.setdefault('vehicles', [])
    found = False
    for v in vehicles:
        if v['vehicle_number'] == veh_no:
            v['visits'] = v.get('visits', 0) + 1
            v['last_seen'] = now.isoformat()
            if email:
                v['email'] = email
            found = True
            break
    if not found:
        vehicles.append({
            "vehicle_number": veh_no,
            "vehicle_type": veh_type,
            "email": email,
            "visits": 1,
            "last_seen": now.isoformat()
        })
    
    save_data(data)
    return jsonify({"message": f"Successfully allocated {best_slot['slot_no']}", "slot": best_slot})

def calc_bill(time_in, time_out):
    duration = time_out - time_in
    total_mins = duration.total_seconds() / 60
    
    if total_mins <= 15:
        return 0, 0, 0, 0, 0  # free
        
    hours = max(1, (duration.total_seconds() + 3599) // 3600)  # ceiling hours
    
    fee = 0
    curr = time_in
    while curr < time_out:
        if 18 <= curr.hour < 22:
            fee += (40 / 60)
        else:
            fee += (20 / 60)
        curr += timedelta(minutes=1)
        
    base_fee = round(fee, 2)
    penalty = 50.0 if hours > 5 else 0.0
    total_before_gst = base_fee + penalty
    gst = round(total_before_gst * 0.05, 2)
    total_amount = total_before_gst + gst
    
    return round(total_amount, 2), base_fee, penalty, gst, round(total_mins/60, 2)


@app.route('/api/search_vehicle', methods=['POST'])
def search_vehicle_for_exit():
    req = request.json
    search_query = req.get('query', '').strip().upper()
    
    data = load_data()
    target_slot = None
    for slot in data['slots']:
        if slot['status'] == 'Occupied' and (slot['vehicle'] == search_query or slot['ticket_id'] == search_query):
            target_slot = slot
            break
            
    if not target_slot:
        return jsonify({"error": "Vehicle not found in parking."}), 404
        
    time_in = datetime.fromisoformat(target_slot['time_in'])
    time_out = datetime.now()
    total_amount, base_fee, penalty, gst, dur_hrs = calc_bill(time_in, time_out)
    
    return jsonify({
        "vehicle": target_slot['vehicle'],
        "slot": target_slot['slot_no'],
        "floor": target_slot['floor'],
        "time_in": time_in.strftime("%I:%M %p"),
        "total_amount": total_amount,
        "raw_time_in": target_slot['time_in'],
        "ticket_id": target_slot['ticket_id']
    })


@app.route('/api/checkout', methods=['POST'])
def exit_vehicle():
    req = request.json
    search_query = req.get('query', '').strip().upper()
    
    data = load_data()
    if "error" in data:
         return jsonify({"error": "System error."}), 500
         
    target_slot = None
    for slot in data['slots']:
        if slot['status'] == 'Occupied' and (slot['vehicle'] == search_query or slot['ticket_id'] == search_query):
            target_slot = slot
            break
            
    if not target_slot:
        return jsonify({"error": "Vehicle not found!"}), 404
        
    time_in = datetime.fromisoformat(target_slot['time_in'])
    time_out = datetime.now()
    
    total_amount, base_fee, penalty, gst, dur_hrs = calc_bill(time_in, time_out)
    
    log = {
        "date": time_out.strftime("%Y-%m-%d"),
        "ticket_id": target_slot['ticket_id'],
        "vehicle": target_slot['vehicle'],
        "vehicle_type": target_slot.get('vehicle_type', 'Regular'),
        "slot": target_slot['slot_no'],
        "landmark": target_slot.get('landmark', 'Main Facility'),
        "time_in_str": time_in.strftime("%Y-%m-%d %I:%M %p"),
        "time_out_str": time_out.strftime("%Y-%m-%d %I:%M %p"),
        "duration_hours": dur_hrs,
        "amount": total_amount,
        "base_fee": base_fee,
        "penalty": penalty,
        "gst": gst,
        "email": target_slot.get('email', '')
    }
    
    data.setdefault('revenue_logs', []).append(log)
    
    target_slot['status'] = 'Free'
    target_slot['vehicle'] = None
    target_slot['time_in'] = None
    target_slot['ticket_id'] = None
    target_slot['vehicle_type'] = None
    if 'email' in target_slot:
        target_slot['email'] = None
    
    save_data(data)
    
    return jsonify({
        "message": "Checkout successful",
        "bill": log
    })

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

@app.route('/api/email', methods=['POST'])
def send_email_bill():
    req = request.json
    recipient = req.get('email', '').strip()
    bill = req.get('bill', {})
    
    if not recipient:
        return jsonify({"error": "No email provided."}), 400
        
    # ========================================================
    # ACTION REQUIRED: ENTER YOUR GMAIL DETAILS HERE
    # ========================================================
    SENDER_EMAIL = "shreeskanda2715@gmail.com"  # e.g., "myproject@gmail.com"
    APP_PASSWORD = "mbob nqaq wpmy lzdg" # e.g., "abcd efgh ijkl mnop"
    # Note: You MUST use an App Password. Normal Google passwords won't work!
    # Go to Google Account -> Security -> 2-Step Verification -> App Passwords
    # ========================================================
    
    if SENDER_EMAIL == "your_email@gmail.com":
        return jsonify({"error": "SMTP Not Configured! Please open app.py line 269 and enter your Gmail and App Password to enable real sending."}), 500

    subject = f"Your Parking Receipt - NEXGEN PARK ({bill.get('ticket_id')})"
    
    body = f"""
    ======================================
              NEXGEN PARK RECEIPT
    ======================================
    Ticket ID: {bill.get('ticket_id')}
    Vehicle: {bill.get('vehicle')} ({bill.get('vehicle_type')})
    Slot: {bill.get('slot')}
    
    Time In: {bill.get('time_in_str')}
    Time Out: {bill.get('time_out_str')}
    Total Duration: {bill.get('duration_hours')} Hrs
    
    Base Fee: Rs. {bill.get('base_fee')}
    Penalty (> 5 Hrs): Rs. {bill.get('penalty')}
    GST (5%): Rs. {bill.get('gst')}
    
    TOTAL CHARGE: Rs. {bill.get('amount')}
    ======================================
    Thank you for parking with us! Drive Safe!
    """
    
    msg = MIMEMultipart()
    msg['From'] = SENDER_EMAIL
    msg['To'] = recipient
    msg['Subject'] = subject
    msg.attach(MIMEText(body, 'plain'))
    
    try:
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(SENDER_EMAIL, APP_PASSWORD)
        text = msg.as_string()
        server.sendmail(SENDER_EMAIL, recipient, text)
        server.quit()
        return jsonify({"message": f"Successfully sent email to {recipient}!"}), 200
    except Exception as e:
        return jsonify({"error": f"SMTP Error or Invalid Gmail Password: {str(e)}"}), 500
    
@app.route('/api/book', methods=['POST'])
def book_slot():
    req = request.json
    veh_no = req.get('vehicle_number', '').strip().upper()
    veh_type = req.get('vehicle_type', 'Regular')
    
    data = load_data()
    
    best_slot = None
    for slot in data['slots']:
        if slot['status'] == 'Free':
            if veh_type == 'EV' and slot['category'] == 'EV':
                best_slot = slot; break
                
    if not best_slot:
        for slot in data['slots']:
            if slot['status'] == 'Free' and slot['category'] == 'Regular':
                best_slot = slot; break
                
    if not best_slot:
         return jsonify({"error": "Parking Full! Cannot book."}), 400
         
    now = datetime.now()
    best_slot['status'] = 'Reserved'
    best_slot['vehicle'] = veh_no
    best_slot['vehicle_type'] = veh_type
    ticket_id = f"BKG-{best_slot['slot_no']}-{now.strftime('%H%M%S')}"
    best_slot['ticket_id'] = ticket_id
    best_slot['booking_time'] = now.isoformat()
    
    data.setdefault('bookings', []).append({
        "ticket_id": ticket_id,
        "slot_no": best_slot['slot_no'],
        "vehicle_no": veh_no,
        "booking_time": now.isoformat()
    })
    
    save_data(data)
    return jsonify({"message": f"Successfully pre-booked slot {best_slot['slot_no']}", "ticket_id": ticket_id})

@app.route('/api/login', methods=['POST'])
def login():
    req = request.json
    username = req.get('username', '').strip()
    password = req.get('password', '').strip()
    
    data = load_data()
    staff_members = data.get('staff', [])
    
    # Check if DB is totally new/empty for staff
    if not staff_members and username == 'admin' and password == 'admin':
        return jsonify({"message": "Default admin logged in"}), 200
        
    for staff in staff_members:
        if staff['username'] == username and staff['password'] == password:
            return jsonify({"message": "Login successful"}), 200
            
    return jsonify({"error": "Invalid username or password"}), 401

@app.route('/api/register', methods=['POST'])
def register():
    req = request.json
    username = req.get('username', '').strip()
    password = req.get('password', '').strip()
    
    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400
        
    data = load_data()
    staff_members = data.setdefault('staff', [])
    
    for staff in staff_members:
        if staff['username'] == username:
            return jsonify({"error": "Username already exists"}), 400
            
    staff_members.append({
        "username": username,
        "password": password
    })
    
    save_data(data)
    return jsonify({"message": "Staff registered successfully"}), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
