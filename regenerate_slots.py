import json
import os

def generate_database():
    data = {
        "slots": [],
        "vehicles": [],
        "bookings": [],
        "revenue_logs": [],
        "staff": [{"username": "admin", "password": "password"}]
    }
    
    floors = ['A', 'B', 'C', 'D', 'E']
    per_floor = 80
    
    for f in floors:
        for i in range(1, per_floor + 1):
            slot_no = f"{f}{str(i).zfill(2)}"
            
            # Determine category, allowed types, and landmarks
            if i <= 10:
                cat = "VIP"
                allowed = "Both"
                landmark = "Near Main Elevator"
            elif i <= 15:
                cat = "Disabled"
                allowed = "Both"
                landmark = "West Wing, Ground Access"
            elif i <= 25:
                cat = "EV"
                allowed = "Both"
                landmark = "South Wing, Charging Array"
            elif i <= 50:
                cat = "2-Wheeler"
                allowed = "2-wheeler"
                landmark = "East Wing, Bike Zone"
            else:
                cat = "4-Wheeler"
                allowed = "4-wheeler"
                landmark = "North Wing, Standard Bay"
                
            data["slots"].append({
                "slot_no": slot_no,
                "floor": f,
                "category": cat,
                "allowed_type": allowed,
                "landmark": landmark,
                "status": "Free",
                "vehicle": None,
                "vehicle_type": None,
                "time_in": None,
                "ticket_id": None,
                "email": None
            })
            
    with open('parking.json', 'w') as out:
        json.dump(data, out, indent=2)
        
if __name__ == '__main__':
    generate_database()
