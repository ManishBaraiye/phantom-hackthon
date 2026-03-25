# C++ Backend for Academic Record Platform

## Overview
Simple C++ REST API backend replacing Node.js server.js. Exact endpoint match for frontend compatibility.

## Prerequisites
- CMake 3.10+
- C++17 compiler (MSVC/GCC/Clang)
- Git/curl (to fetch libs)

## Setup (one-time)
```bash
cd cpp-backend
mkdir libs &amp;&amp; cd libs
# Fetch headers (no install needed)
curl -L -o json.hpp https://github.com/nlohmann/json/releases/download/v3.11.3/json.hpp
curl -L -o crow_all.h https://raw.githubusercontent.com/CrowCpp/Crow/master/include/crow_all.h
cd ..
```

## Build
```bash
mkdir build &amp;&amp; cd build
cmake ..
cmake --build . --config Release
```

## Run
```bash
./Release/main.exe
```
Server on `http://localhost:3000`. Test frontend (stop JS server first).

## Test Endpoints (curl)
```bash
# Register
curl -X POST -H "Content-Type: application/json" -d {"email":"test@uni"} http://localhost:3000/api/register

# Login
curl -X POST -H "Content-Type: application/json" -d {"email":"test@uni"} http://localhost:3000/api/login

# Get records
curl http://localhost:3000/api/records

# Add academic
curl -X POST -H "Content-Type: application/json" -d {"name":"Test Course","credits":3,"grade":3.5} http://localhost:3000/api/academic
```

## Data
Persists to `../data/users.json`.

## Stop
Ctrl+C. Frontend uses localhost:3000/api unchanged.

