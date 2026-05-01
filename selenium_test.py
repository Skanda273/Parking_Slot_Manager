import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select

def run_test():
    print("Starting Selenium Test for NexGen Parking Manager...")
    driver = webdriver.Chrome()
    driver.maximize_window()
    
    try:
        driver.get("http://127.0.0.1:5000")
        wait = WebDriverWait(driver, 5)
        
        # 1. Admin Login
        print("Navigating to Staff Login...")
        driver.find_element(By.ID, "tab-admin").click()
        time.sleep(1)
        driver.find_element(By.ID, "admin-user").send_keys("admin")
        driver.find_element(By.ID, "admin-pass").send_keys("admin")
        driver.find_element(By.XPATH, "//*[@id='login-form']//button").click()
        
        wait.until(EC.visibility_of_element_located((By.ID, "main-dashboard-app")))
        print("Admin Login Successful.")
        time.sleep(2)
        
        initial_avail = int(driver.find_element(By.ID, "avail-slots").text)
        initial_occ = int(driver.find_element(By.ID, "occ-slots").text)
        print(f"Initial Available Slots: {initial_avail}, Occupied: {initial_occ}")
        
        # 2. Add Vehicle
        print("\nNavigating to Vehicle Entry...")
        driver.find_element(By.XPATH, "//li[@data-tab='entry']").click()
        time.sleep(1)
        
        test_vehicle_no = "TEST9999"
        driver.find_element(By.ID, "entry-vehicle-no").send_keys(test_vehicle_no)
        Select(driver.find_element(By.ID, "entry-type")).select_by_value("EV")
        
        driver.find_element(By.XPATH, "//*[@id='entry-form']//button[@type='submit']").click()
        
        toast = wait.until(EC.visibility_of_element_located((By.CLASS_NAME, "toast")))
        print(f"Entry Result: {toast.text}")
        time.sleep(2) 
        
        # 3. Verify Dashboard Updates
        print("\nVerifying Dashboard Updates...")
        driver.find_element(By.XPATH, "//li[@data-tab='dashboard']").click()
        time.sleep(2)
        
        new_avail = int(driver.find_element(By.ID, "avail-slots").text)
        new_occ = int(driver.find_element(By.ID, "occ-slots").text)
        
        assert new_avail == initial_avail - 1, "Available slots did not decrease!"
        assert new_occ == initial_occ + 1, "Occupied slots did not increase!"
        print("Dashboard successfully updated.")
        
        # 4. Simulate Two-Step Exit and Bill
        print("\nNavigating to Vehicle Exit...")
        driver.find_element(By.XPATH, "//li[@data-tab='exit']").click()
        time.sleep(1)
        
        # Search Step
        driver.find_element(By.ID, "exit-query").send_keys(test_vehicle_no)
        driver.find_element(By.XPATH, "//*[@id='exit-search-form']//button[@type='submit']").click()
        
        # Check Preview Stage
        wait.until(EC.visibility_of_element_located((By.ID, "checkout-preview")))
        print("Vehicle Details previewed perfectly.")
        
        # Confirm Checkout Step
        driver.find_element(By.ID, "btn-confirm-checkout").click()
        
        bill_panel = wait.until(EC.visibility_of_element_located((By.ID, "bill-result")))
        print("Vehicle Checked Out. Invoice details displayed.")
        
        # Extract Bill Data
        bill_text = driver.find_element(By.ID, "bill-details").text
        print("\n--- INVOICE PRINT ---")
        print(bill_text)
        print("---------------------")
        
        print("Tests completely passed.")
        
        time.sleep(3) 
        
    except Exception as e:
        print(f"Test Failed: {e}")
    finally:
        driver.quit()

if __name__ == "__main__":
    run_test()
