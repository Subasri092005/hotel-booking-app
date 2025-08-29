import { useState, useEffect } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Box,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import WifiIcon from "@mui/icons-material/Wifi";
import PoolIcon from "@mui/icons-material/Pool";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import FreeBreakfastIcon from "@mui/icons-material/FreeBreakfast";
import LocalParkingIcon from "@mui/icons-material/LocalParking";
import SpaIcon from "@mui/icons-material/Spa";
import RoomServiceIcon from "@mui/icons-material/RoomService";




function App() {
  const [hotels, setHotels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredHotels, setFilteredHotels] = useState([]);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [showRooms, setShowRooms] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomCount, setRoomCount] = useState(1);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [activeTab, setActiveTab] = useState("Home");

  // Fetch hotels
  useEffect(() => {
    setLoading(true);
    fetch("http://127.0.0.1:8000/hotels")
      .then((res) => res.json())
      .then((data) => {
        console.log("Fetched Hotels:", data);
        setHotels(data.hotels || []);
        setFilteredHotels(data.hotels || []);
      })
      .catch((error) => console.error("Fetch hotels error:", error))
      .finally(() => setLoading(false));
  }, []);

  // Handle search
const amenities = [
  { name: "Free Wi-Fi", icon: <WifiIcon sx={{ mr: 1 }} /> },
  { name: "Swimming Pool", icon: <PoolIcon sx={{ mr: 1 }} /> },
  { name: "Gym Access", icon: <FitnessCenterIcon sx={{ mr: 1 }} /> },
  { name: "Complimentary Breakfast", icon: <FreeBreakfastIcon sx={{ mr: 1 }} /> },
  { name: "Parking Available", icon: <LocalParkingIcon sx={{ mr: 1 }} /> },
  { name: "Spa and Wellness Center", icon: <SpaIcon sx={{ mr: 1 }} /> },
  { name: "Room Service", icon: <RoomServiceIcon sx={{ mr: 1 }} /> },
];

  const handleSearch = (e) => {
    const query = e.target.value.toLowerCase();
    setSearchQuery(query);
    setFilteredHotels(
      hotels.filter((h) => h.name?.toLowerCase().includes(query))
    );
  };

  // Switch tabs
  const handleTabClick = (tab) => {
    setActiveTab(tab);
  };

  // Load rooms for a hotel
  const handleHotelClick = (hotel) => {
    console.log("Selected Hotel:", hotel);
    setSelectedHotel(hotel);
    setLoading(true);
    fetch(`http://127.0.0.1:8000/hotels/${hotel.id}/rooms`)
      .then((res) => res.json())
      .then((data) => {
        console.log("Fetched Rooms:", data);
        setRooms(data.rooms || []);
        setShowRooms(true);
      })
      .catch((error) => console.error("Fetch rooms error:", error))
      .finally(() => setLoading(false));
  };

  const handleBackToHotels = () => {
    setShowRooms(false);
    setSelectedHotel(null);
    setRooms([]);
  };

  // Book room handler
  const handleBook = async () => {
  if (!checkIn || !checkOut || !name || !email || !phone) {
    alert("Please fill all required fields");
    return;
  }

  // --- Date Validation Start ---
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Remove time part for accurate comparison
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  if (checkInDate < today) {
    alert("Check-in date cannot be in the past!");
    return;
  }

  if (checkOutDate <= checkInDate) {
    alert("Check-out date must be after the check-in date!");
    return;
  }
  // --- Date Validation End ---

  try {
    const quotedPrice = parseFloat(selectedRoom.price) * roomCount;
    const res = await fetch("http://127.0.0.1:8000/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        room_type: selectedRoom.room_type,
        branch_id: selectedRoom.branch_id,
        room_id: selectedRoom.room_id,
        rooms: roomCount,
        check_in: checkIn,
        check_out: checkOut,
        name,
        email,
        phone,
        quotedprice: quotedPrice,
        finalprice: quotedPrice,
      }),
    });

    const data = await res.json();
    alert(res.ok ? "Booking created" : `Booking failed: ${data.message}`);
    if (res.ok) setOpenDialog(false);
  } catch (error) {
    console.error("Booking error:", error);
    alert("Booking failed: Network or server error");
  }
};


  const getRoomStatus = (room) => {
    return room.occupancy >= 100 ? "Booked" : "Available";
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100vw",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflowX: "hidden",
      }}
    >
      {/* Header */}
      <AppBar position="static" color="primary">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: "bold" }}>
            🏨 MakeYOURHotel
          </Typography>
          {["Home", "Login"].map((tab) => (
            <Button
              key={tab}
              color="inherit"
              sx={{
                bgcolor: activeTab === tab ? "primary.dark" : "inherit",
                borderRadius: 2,
                mx: 0.5,
              }}
              onClick={() => handleTabClick(tab)}
            >
              {tab}
            </Button>
          ))}
        </Toolbar>
      </AppBar>

      {/* Home Section with Hotels Grid below search */}
      {activeTab === "Home" && !showRooms && (
        <Box sx={{ width: "100vw", minHeight: "100vh", bgcolor: "#f5f5f5c5" }}>
          <Box
            sx={{
              position: "relative",
              width: "100vw",
              minHeight: 320,
              backgroundImage: `url('https://unsplash.com/photos/persons-feet-resting-by-a-calm-lake-at-dusk-TPpcwkEKkJ8')`,
              backgroundRepeat: "no-repeat",
              backgroundSize: "cover",
              backgroundPosition: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              textAlign: "center",
            }}
          >
            {/* Overlay */}
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                bgcolor: "rgba(0,0,0,0.5)",
              }}
            ></Box>

            <Box sx={{ zIndex: 2 }}>
              <Typography variant="h2" sx={{ fontWeight: "bold", mb: 2 }}>
                Book Your Dream Hotel
              </Typography>
              <Typography variant="h6" sx={{ mb: 4 }}>
                Luxury, Comfort, and Convenience at the Best Prices
              </Typography>
              <Box sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
                <TextField
                  placeholder="Search by hotel name"
                  value={searchQuery}
                  onChange={handleSearch}
                  sx={{
                    bgcolor: "white",
                    borderRadius: 2,
                    width: 300,
                  }}
                />
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<SearchIcon />}
                >
                  Search
                </Button>
              </Box>
            </Box>
          </Box>
          {/* Hotels Grid directly below search */}
          <Box sx={{ p: 4, width: "100vw" }}>
            <Typography variant="h4" sx={{ mb: 3 }} color="black">
              Our Hotels
            </Typography>
            {filteredHotels.length === 0 ? (
              <Typography>No hotels found. Check API or search query.</Typography>
            ) : (
              <Grid container spacing={3}>
                {filteredHotels.map((hotel, index) => (
                  <Grid item xs={12} sm={6} md={4} key={index}>
                    <Card
                      sx={{ height: "100%", cursor: "pointer" }}
                      onClick={() => handleHotelClick(hotel)}
                    >
                      <CardMedia
                        component="img"
                        height="200"
                        src={(() => {
                          const name = hotel.name?.toLowerCase() || "";
                          if (name.includes("sunlit")) return "/images/hotel5.jpg";
                          if (name.includes("retroglow")) return "/images/hotel1.jpg";
                          if (name.includes("city palace")) return "/images/hotel3.jpg";
                          if (name.includes("aurora palace")) return "/images/hotel4.jpg";
                          // fallback to id or numbered image
                          if (hotel.id === 1) return "/images/hotel1.jpg";
                          if (hotel.id === 2) return "/images/hotel2.jpg";
                          if (hotel.id === 3) return "/images/hotel3.jpg";
                          if (hotel.id === 4) return "/images/hotel4.jpg";
                          if (hotel.id === 5) return "/images/hotel5.jpg";
                          return "/images/default-hotel.jpg";
                        })()}
                        alt={hotel.name || "Hotel"}
                        onError={e => { e.target.onerror = null; e.target.src = "/images/default-hotel.jpg"; }}
                      />
                      <CardContent>
                        <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                          {hotel.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Click to view available rooms
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        </Box>
      )}
<Box sx={{ p: 4, textAlign: "center", backgroundColor: "#f8f9fa" }}>
  <Typography variant="h4" sx={{ mb: 3, fontWeight: "bold", color: "#333" }}>
    Hotel Amenities
  </Typography>
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
      gap: 2,
      justifyContent: "center",
    }}
  >
    {amenities.map((amenity, index) => (
      <Card
        key={index}
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: 3,
          borderRadius: 2,
          backgroundColor: "white",
        }}
      >
        {amenity.icon}
        <Typography sx={{ fontWeight: "500", color: "#555" }}>
          {amenity.name}
        </Typography>
      </Card>
    ))}
  </Box>
</Box>


      {/* Rooms Grid */}
      {showRooms && (
        <Box sx={{ p: 4, width: "100vw", minHeight: "100vh" }}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={handleBackToHotels}
            variant="outlined"
            sx={{ mb: 3 }}
          >
            Back to Hotels
          </Button>
          <Typography variant="h4" sx={{ mb: 3 }}>
            Available Rooms
          </Typography>
          <Grid container spacing={3}>
            {rooms.map((room, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Card sx={{ height: "100%" }}>
                  <CardMedia
                    component="img"
                    height="200"
                    src={(() => {
                      // Map room type to image file
                      const type = room.room_type?.toLowerCase() || "";
                      if (type.includes("deluxe")) return "/images/room-deluxe.jpg";
                      if (type.includes("luxury")) return "/images/room-luxury.jpg";
                      if (type.includes("premium")) return "/images/room-premium.jpg";
                      if (type.includes("suite")) return "/images/room-suite.jpg";
                      if (type.includes("retroglow")) return "/images/room-retroglow.jpg";
                      if (type.includes("standard")) return "/images/room-standard.jpg";
                      if (type.includes("sunlit")) return "/images/room-sunlit.jpg";
                      return "/images/room-default.jpg";
                    })()}
                    alt={room.room_type || "Room"}
                    onError={e => { e.target.onerror = null; e.target.src = "/images/room-default.jpg"; }}
                  />
                  <CardContent>
                    <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                      {room.room_type}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Price: ₹{room.price}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: getRoomStatus(room) === "Booked" ? "red" : "green",
                        fontWeight: "bold",
                      }}
                    >
                      Status: {getRoomStatus(room)}
                    </Typography>
                    <Button
                      variant="contained"
                      color="primary"
                      sx={{ mt: 2 }}
                      disabled={getRoomStatus(room) === "Booked"}
                      onClick={() => {
                        setSelectedRoom(room);
                        setOpenDialog(true);
                      }}
                    >
                      {getRoomStatus(room) === "Booked"
                        ? "Not Available"
                        : "Book Now"}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Booking Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Book {selectedRoom?.room_type} at {selectedHotel?.name}
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fullWidth
            sx={{ mb: 2 }}
          />
          <TextField
            label="Phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            fullWidth
            sx={{ mb: 2 }}
          />
         <LocalizationProvider dateAdapter={AdapterDayjs}>
  <DatePicker
    label="Check-in Date"
    value={checkIn ? dayjs(checkIn) : null}
    disablePast
    onChange={(newValue) => setCheckIn(newValue ? newValue.format('YYYY-MM-DD') : '')}
    renderInput={(params) => <TextField {...params} fullWidth sx={{ mb: 2 }} />}
  />
</LocalizationProvider>

<LocalizationProvider dateAdapter={AdapterDayjs}>
  <DatePicker
    label="Check-out Date"
    value={checkOut ? dayjs(checkOut) : null}
    minDate={checkIn ? dayjs(checkIn).add(1, 'day') : dayjs()}
    onChange={(newValue) => setCheckOut(newValue ? newValue.format('YYYY-MM-DD') : '')}
    renderInput={(params) => <TextField {...params} fullWidth sx={{ mb: 2 }} />}
  />
</LocalizationProvider>


        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)} color="secondary">
            Cancel
          </Button>
          <Button variant="contained" color="primary" onClick={handleBook}>
            Confirm Booking
          </Button>
        </DialogActions>
      </Dialog>

      {/* Footer */}
      <Box
        sx={{
          mt: "auto",
          bgcolor: "primary.main",
          color: "white",
          p: 2,
          textAlign: "center",
          width: "100vw"
        }}
      >
        <Typography variant="body2">
          © 2025 HOTEL UR WAY. All rights reserved.
        </Typography>
      </Box>
    </Box>
  );
}


export default App;
