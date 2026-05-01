import json

def expand_vip():
    try:
        with open('parking.json', 'r') as f:
            data = json.load(f)
    except:
        return
        
    for slot in data['slots']:
        # Extract number (e.g. A12 -> 12)
        try:
            num = int(slot['slot_no'][1:])
            # Re-map categories
            if num <= 10:
                slot['category'] = 'VIP'
            elif num <= 15:
                slot['category'] = 'Disabled'
            elif num <= 25:
                slot['category'] = 'EV'
            else:
                slot['category'] = 'Regular'
        except:
            pass
            
    with open('parking.json', 'w') as f:
        json.dump(data, f, indent=2)

if __name__ == '__main__':
    expand_vip()
