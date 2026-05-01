import os
from PIL import Image
import colorsys

def change_hue(image_path, hue_shift_amount, output_path):
    img = Image.open(image_path).convert('RGBA')
    width, height = img.size
    
    pixels = img.load()
    
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a > 0:
                h, l, s = colorsys.rgb_to_hls(r/255.0, g/255.0, b/255.0)
                # Keep lightness and saturation, just shift the hue
                h = (h + hue_shift_amount) % 1.0
                
                new_r, new_g, new_b = colorsys.hls_to_rgb(h, l, s)
                pixels[x, y] = (int(new_r * 255), int(new_g * 255), int(new_b * 255), a)
                
    img.save(output_path, "PNG")

base_dir = r"c:\Users\Shree Skanda V\OneDrive\Desktop\Parking Slot Manager Parvam\static\images"
images = ["suv.png", "sedan.png", "bike.png"]
# 6 hue shifts
hues = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]

for img_name in images:
    base_path = os.path.join(base_dir, img_name)
    if os.path.exists(base_path):
        name, ext = os.path.splitext(img_name)
        for i, h in enumerate(hues):
            out_path = os.path.join(base_dir, f"{name}_{i}{ext}")
            change_hue(base_path, h, out_path)
            print(f"Generated {out_path}")
