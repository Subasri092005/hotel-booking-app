from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build
import pathlib
from datetime import datetime
import uuid

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]
service_account_file = os.getenv("SERVICE_ACCOUNT_FILE")
sheet_id = os.getenv("GOOGLE_SHEET_ID")

script_dir = pathlib.Path(__file__).parent
service_account_path = (script_dir / service_account_file).resolve()

creds = Credentials.from_service_account_file(str(service_account_path), scopes=SCOPES)
service = build("sheets", "v4", credentials=creds)
SHEET_ID = sheet_id

@app.get("/test")
def test_connection():
    print("DEBUG: /test endpoint called")
    try:
        sheet = service.spreadsheets()
        result = sheet.values().get(spreadsheetId=SHEET_ID, range="'RoomsMaster'!A1:Z10").execute()
        hotels = result.get("values", [])
        print(f"DEBUG: Test found {len(hotels)} rows in RoomsMaster")
        return {
            "status": "connected",
            "sheet_id": SHEET_ID,
            "rows_found": len(hotels),
            "sample_data": hotels[:3] if hotels else []
        }
    except Exception as e:
        print(f"DEBUG: Test connection failed: {e}")
        return {
            "status": "error",
            "error": str(e),
            "sheet_id": SHEET_ID
        }

@app.get("/")
def root():
    return {"message": "Backend running", "sheet_id": SHEET_ID}

@app.get("/hotels")
def get_hotels():
    sheet = service.spreadsheets()

    # Get branch data
    branch_data = sheet.values().get(
        spreadsheetId=SHEET_ID, 
        range="'Branches'!A2:Z"
    ).execute().get("values", [])

    hotels = []
    for branch in branch_data[:5]:  # Only first 5 hotels
        if len(branch) >= 2:
            hotels.append({
                "id": branch[0],
                "branch_id": branch[0],
                "name": branch[1]
            })

    return {"hotels": hotels}


@app.get("/hotels/{branch_id}/rooms")
def get_rooms_by_branch(branch_id: str):
    sheet = service.spreadsheets()

    # Get room data from RoomsMaster
    rooms_data = sheet.values().get(
        spreadsheetId=SHEET_ID,
        range="'RoomsMaster'!A2:Z"
    ).execute().get("values", [])

    # Get inventory data (Booked rooms info)
    inventory_data = sheet.values().get(
        spreadsheetId=SHEET_ID,
        range="'Inventory'!A2:D"
    ).execute().get("values", [])

    inventory_lookup = {}
    for row in inventory_data:
        if len(row) >= 4:
            inv_branch, room_id, booked = row[1], row[2], row[3]
            if inv_branch and room_id:
                inventory_lookup[(inv_branch, room_id)] = int(booked) if booked else 0

    rooms = []
    for room in rooms_data:
        if len(room) >= 7 and room[1] == branch_id:
            room_id = room[0]
            total_rooms = int(room[6]) if room[6].isdigit() else 10  # assume default 10 rooms if empty
            booked_rooms = inventory_lookup.get((branch_id, room_id), 0)
            available_rooms = max(total_rooms - booked_rooms, 0)

            rooms.append({
                "room_type": room[2],
                "price": room[5],
                "total_rooms": total_rooms,
                "booked_rooms": booked_rooms,
                "available_rooms": available_rooms,
                "branch_id": branch_id,
                "room_id": room_id
            })

    return {"rooms": rooms}


@app.get("/offers")
def get_offers():
    offers = [
        {"title": "Summer Special", "description": "Flat 20% off on Deluxe Rooms", "code": "SUMMER20"},
        {"title": "Weekend Getaway", "description": "Book 2 nights and get 1 night free", "code": "WEEKEND3"},
        {"title": "Luxury Upgrade", "description": "Free upgrade to Suite for Premium bookings", "code": "UPGRADEFREE"},
        {"title": "Early Bird", "description": "10% off for bookings made 30 days in advance", "code": "EARLY10"},
        {"title": "Family Pack", "description": "Kids stay free with family rooms", "code": "FAMILYFREE"},
    ]
    return {"offers": offers}




@app.get("/hotels/priced")
def get_priced_hotels(branch_name: str = None, min_price: float = None, max_price: float = None, room_type: str = None):
    print(f"DEBUG: /hotels/priced called with filters - branch_name: {branch_name}, min_price: {min_price}, max_price: {max_price}, room_type: {room_type}")
    
    sheet = service.spreadsheets()
    result = sheet.values().get(spreadsheetId=SHEET_ID, range="'RoomsMaster'!A2:Z").execute()
    hotels = result.get("values", [])
    print(f"DEBUG: Found {len(hotels)} hotels in RoomsMaster")
    
    priced_hotels = []
    rate_data = sheet.values().get(spreadsheetId=SHEET_ID, range="'RateCalendar'!A2:Z").execute().get("values", [])
    print(f"DEBUG: Found {len(rate_data)} rate entries")
    
    # Get branch data with headers to find correct column positions
    branch_lookup = {}
    try:
        branch_headers = sheet.values().get(spreadsheetId=SHEET_ID, range="'Branches'!A1:Z1").execute().get("values", [[]])[0]
        branch_data = sheet.values().get(spreadsheetId=SHEET_ID, range="'Branches'!A2:Z").execute().get("values", [])
        print(f"DEBUG: Branch headers: {branch_headers}")
        print(f"DEBUG: Found {len(branch_data)} branch rows")
        
        # Find column indices for BranchID and BranchName
        branch_id_col = None
        branch_name_col = None
        for i, header in enumerate(branch_headers):
            if header == "BranchID":
                branch_id_col = i
            elif header == "BranchName":
                branch_name_col = i
        
        print(f"DEBUG: BranchID column: {branch_id_col}, BranchName column: {branch_name_col}")
        
        # Create branch lookup dictionary
        if branch_id_col is not None and branch_name_col is not None:
            for branch in branch_data:
                if len(branch) > max(branch_id_col, branch_name_col):
                    branch_id = branch[branch_id_col]
                    branch_name = branch[branch_name_col]
                    if branch_id and branch_name:
                        branch_lookup[branch_id] = branch_name
                        print(f"DEBUG: Added branch mapping: {branch_id} -> {branch_name}")
    except Exception as e:
        print(f"DEBUG: Error reading Branches sheet: {e}")
        print("DEBUG: Using fallback branch names")
        # Fallback: use branch_id as name if Branches sheet is not available
        for hotel in hotels:
            if len(hotel) > 1 and hotel[1]:
                branch_lookup[hotel[1]] = f"Branch {hotel[1]}"

    for hotel in hotels:
        print(f"DEBUG: Processing hotel: {hotel}")
        # Expect at least: A room_id, B branch_id, C room_type, F base_wb
        if len(hotel) < 6:
            print(f"DEBUG: Skipping hotel with insufficient data: {hotel}")
            continue
        room_id = hotel[0]
        branch_id = hotel[1]
        room_type_hotel = hotel[2]
        base_wb = hotel[5] if len(hotel) > 5 else ""
        if not room_id or not branch_id or not room_type_hotel or not base_wb:
            print(f"DEBUG: Skipping hotel with missing required fields: {hotel}")
            continue
        try:
            base_price = float(base_wb)
        except Exception as e:
            print(f"DEBUG: Error parsing price for hotel {hotel}: {e}")
            continue

        # find rate adjustment row; tolerate missing columns
        for rate in rate_data:
            if len(rate) < 6:
                continue
            if rate[1] == branch_id and rate[2] == room_id:
                try:
                    adj_base = float(rate[5]) if rate[5] not in (None, "") else 0.0
                except Exception:
                    adj_base = 0.0
                extra_idx_9 = 9
                extra_pct = 0.0
                if len(rate) > extra_idx_9:
                    try:
                        extra_pct = float(rate[extra_idx_9]) if rate[extra_idx_9] not in (None, "") else 0.0
                    except Exception:
                        extra_pct = 0.0
                adj_pct = adj_base + extra_pct
                base_price *= (1 + adj_pct / 100)
                break
        # Get branch name from lookup
        branch_name_display = branch_lookup.get(branch_id, f"Branch {branch_id}")
        
        # Apply filters
        if branch_name and branch_name.lower() not in branch_name_display.lower():
            print(f"DEBUG: Filtered out by branch name: {branch_name_display} (searching for: {branch_name})")
            continue
        if min_price is not None and base_price < min_price:
            print(f"DEBUG: Filtered out by min price: {base_price} < {min_price}")
            continue
        if max_price is not None and base_price > max_price:
            print(f"DEBUG: Filtered out by max price: {base_price} > {max_price}")
            continue
        if room_type and room_type.lower() not in room_type_hotel.lower():
            print(f"DEBUG: Filtered out by room type: {room_type_hotel} (searching for: {room_type})")
            continue
        
        # return identifiers as part of each item so the frontend can book accurately
        priced_hotels.append([room_type_hotel, str(base_price), "50", "normal", branch_id, room_id, branch_name_display])
        print(f"DEBUG: Added hotel: {room_type_hotel} at {branch_name_display} for ₹{base_price}")
    
    print(f"DEBUG: Returning {len(priced_hotels)} hotels")
    return {"hotels": priced_hotels}

@app.get("/branches")
def get_branches():
    print("DEBUG: /branches endpoint called")
    sheet = service.spreadsheets()
    # Get headers to find correct column positions
    try:
        branch_headers = sheet.values().get(spreadsheetId=SHEET_ID, range="'Branches'!A1:Z1").execute().get("values", [[]])[0]
        branch_data = sheet.values().get(spreadsheetId=SHEET_ID, range="'Branches'!A2:Z").execute().get("values", [])
        print(f"DEBUG: Branch headers: {branch_headers}")
        print(f"DEBUG: Found {len(branch_data)} branch rows")
    except Exception as e:
        print(f"DEBUG: Error reading Branches sheet: {e}")
        return {"branches": []}
    
    # Find column indices for BranchID and BranchName
    branch_id_col = None
    branch_name_col = None
    for i, header in enumerate(branch_headers):
        if header == "BranchID":
            branch_id_col = i
        elif header == "BranchName":
            branch_name_col = i
    
    print(f"DEBUG: BranchID column: {branch_id_col}, BranchName column: {branch_name_col}")
    
    branches = []
    if branch_id_col is not None and branch_name_col is not None:
        for branch in branch_data:
            if len(branch) > max(branch_id_col, branch_name_col):
                branch_id = branch[branch_id_col]
                branch_name = branch[branch_name_col]
                if branch_id and branch_name:
                    branches.append({
                        "id": branch_id,
                        "name": branch_name,
                        "location": ""  # No location column specified
                    })
                    print(f"DEBUG: Added branch: {branch_id} -> {branch_name}")
    else:
        print("DEBUG: Could not find BranchID or BranchName columns")
    
    print(f"DEBUG: Returning {len(branches)} branches")
    return {"branches": branches}

@app.get("/room-types")
def get_room_types():
    print("DEBUG: /room-types endpoint called")
    sheet = service.spreadsheets()
    result = sheet.values().get(spreadsheetId=SHEET_ID, range="'RoomsMaster'!A2:Z").execute()
    hotels = result.get("values", [])
    room_types = set()
    for hotel in hotels:
        if len(hotel) >= 3:
            room_types.add(hotel[2])
            print(f"DEBUG: Found room type: {hotel[2]}")
    
    room_types_list = list(room_types)
    print(f"DEBUG: Returning {len(room_types_list)} room types: {room_types_list}")
    return {"room_types": room_types_list}

@app.post("/book")
async def book_hotel(request: Request):
    data = await request.json()
    sheet = service.spreadsheets()

    room_type = data.get("room_type")
    branch_id = data.get("branch_id")
    room_id = data.get("room_id")
    rooms = int(data.get("rooms", 1))
    check_in = data.get("check_in")
    check_out = data.get("check_out")
    adults = int(data.get("adults", 1))
    children = int(data.get("children", 0))
    name = data.get("name")
    email = data.get("email")
    phone = data.get("phone")
    breakfastplan = data.get("breakfastplan", "No")
    quotedprice = float(data.get("quotedprice", 0))
    finalprice = float(data.get("finalprice", 0))
    notes = data.get("notes", "")

    rooms_data = sheet.values().get(spreadsheetId=SHEET_ID, range="'RoomsMaster'!A2:J").execute().get("values", [])

    # Try to resolve the room row by room_id if provided, otherwise by (branch_id, room_type)
    matched_room = None
    if room_id:
        for room in rooms_data:
            if room[0] == room_id and room[1] == branch_id:
                matched_room = room
                break
    else:
        for room in rooms_data:
            if room[2] == room_type and room[1] == branch_id:
                matched_room = room
                break

    if not matched_room:
        raise HTTPException(status_code=404, detail="Room type or branch not found")

    inv_data = sheet.values().get(spreadsheetId=SHEET_ID, range="'Inventory'!A2:D").execute().get("values", [])

    inv_row_index = None
    current_booked = 0
    for idx, inv in enumerate(inv_data):
        if inv[1] == branch_id and inv[2] == matched_room[0]:
            inv_row_index = idx + 2  # account for header offset starting at A2
            current_booked = int(inv[3]) if inv[3] else 0
            break

    if inv_row_index is None:
        # If no inventory row exists for this (branch_id, room_id), create one starting with the booked rooms
        new_booked = rooms
        sheet.values().append(
            spreadsheetId=SHEET_ID,
            range="Inventory!A1",
            valueInputOption="RAW",
            insertDataOption="INSERT_ROWS",
            body={"values": [[str(uuid.uuid4()), branch_id, matched_room[0], str(new_booked)]]}
        ).execute()
    else:
        # Increment booked count without comparing to max_adults (was incorrect)
        new_booked = current_booked + rooms
        sheet.values().update(
            spreadsheetId=SHEET_ID,
            range=f"'Inventory'!D{inv_row_index}",
            valueInputOption="RAW",
            body={"values": [[str(new_booked)]]}
        ).execute()

    booking_row = [
        str(uuid.uuid4()),  # bookingid
        datetime.now().isoformat(),  # createdat
        branch_id,
        matched_room[0],  # roomtypeid
        name,
        email,
        phone,
        check_in,
        check_out,
        str(adults),
        str(children),
        breakfastplan,
        str(quotedprice),
        str(finalprice),
        "Confirmed",
        notes
    ]
    sheet.values().append(
        spreadsheetId=SHEET_ID,
        range="Bookings!A1",
        valueInputOption="RAW",
        insertDataOption="INSERT_ROWS",
        body={"values": [booking_row]}
    ).execute()
    return {"message": f"Booked {rooms} rooms of type {room_type}", "new_booked": new_booked}
