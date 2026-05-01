import json

def expand_slots():
    try:
        with open('parking.json', 'r') as f:
            data = json.load(f)
    except:
        data = {"slots": [], "vehicles": [], "bookings": [], "revenue_logs": [], "staff": [{"username":"admin", "password":"password"}]}
        
    old_slots = data['slots']
    new_slots = []
    
    floors = ['A', 'B', 'C', 'D', 'E']
    per_floor = 60
    
    for f in floors:
        for i in range(1, per_floor + 1):
            slot_no = f"{f}{i}"
            
            # Find if this slot already has data in old_slots
            existing = next((s for s in old_slots if s['slot_no'] == slot_no), None)
            if existing:
                new_slots.append(existing)
                continue
                
            # Assign categories dynamically
            if i <= 2:
                cat = "VIP"
            elif i <= 5:
                cat = "Disabled"
            elif i <= 15:
                cat = "EV"
            else:
                cat = "Regular"
                
            new_slots.append({
                "slot_no": slot_no,
                "floor": f,
                "category": cat,
                "status": "Free",
                "vehicle": None,
                "vehicle_type": None,
                "time_in": None,
                "ticket_id": None,
                "email": None
            })
            
    data['slots'] = new_slots
    
    with open('parking.json', 'w') as f:
        json.dump(data, f, indent=2)

if __name__ == '__main__':
    expand_slots()
