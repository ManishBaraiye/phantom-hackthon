cmake_minimum_required(VERSION 3.10)
project(academic-backend-cpp)

set(CMAKE_CXX_STANDARD 17)

# Libs dir
set(LIBS_DIR ${CMAKE_SOURCE_DIR}/libs)

# Sources
add_executable(main main.cpp)

# Headers (header-only)
target_include_directories(main PRIVATE ${LIBS_DIR})

# Windows MSVC
if(MSVC)
    target_compile_options(main PRIVATE /W4 /O2)
else()
    target_compile_options(main PRIVATE -Wall -Wextra -O2)
endif()

