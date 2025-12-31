#!/usr/bin/env python3

import requests
import json

def test_review_system():
    base_url = "https://weddingmgmt.preview.emergentagent.com"
    
    # Login as customer
    customer_login_response = requests.post(f"{base_url}/api/auth/login", json={
        "email": "customer@test.com",
        "password": "customer123"
    })
    
    if customer_login_response.status_code != 200:
        print(f"Customer login failed: {customer_login_response.status_code}")
        return
    
    customer_token = customer_login_response.json()['access_token']
    headers = {'Authorization': f'Bearer {customer_token}', 'Content-Type': 'application/json'}
    
    # Get customer's bookings
    bookings_response = requests.get(f"{base_url}/api/bookings", headers=headers)
    print(f"Get bookings: {bookings_response.status_code}")
    
    if bookings_response.status_code == 200:
        bookings = bookings_response.json()
        print(f"Found {len(bookings)} bookings")
        
        if bookings:
            booking_id = bookings[0]['id']
            print(f"Using booking: {booking_id}")
            
            # Create review
            review_data = {
                "booking_id": booking_id,
                "rating": 5,
                "comment": "Excellent service! Very professional makeup artist."
            }
            
            review_response = requests.post(f"{base_url}/api/reviews", 
                                          json=review_data, 
                                          headers=headers)
            
            print(f"Review creation: {review_response.status_code}")
            print(f"Review response: {review_response.text}")
            
            if review_response.status_code == 200:
                review_id = review_response.json()['id']
                print(f"Review created with ID: {review_id}")
                
                # Test photo upload endpoint (should fail without files but endpoint should exist)
                photo_response = requests.post(f"{base_url}/api/reviews/{review_id}/upload-images", 
                                             headers=headers)
                print(f"Photo upload test: {photo_response.status_code}")
                print(f"Photo upload response: {photo_response.text}")

if __name__ == "__main__":
    test_review_system()