import json

DATA_FILE = 'parking.json'

with open(DATA_FILE, 'r') as f:
    data = json.load(f)

for slot in data['slots']:
    slot['status'] = 'Free'
    slot['vehicle'] = None
    slot['vehicle_type'] = None
    slot['time_in'] = None
    slot['ticket_id'] = None
    if 'email' in slot:
        slot['email'] = None

data['vehicles'] = []
data['bookings'] = []
data['revenue_logs'] = []
# don't touch staff

with open(DATA_FILE, 'w') as f:
    json.dump(data, f, indent=2)

print("Data reset successfully.")
