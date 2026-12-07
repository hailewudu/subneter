# Subneter — IPv4 Subnet Calculator

A lightweight, responsive IPv4 subnet calculator built with plain HTML, CSS and JavaScript. It runs entirely in the browser; no backend, package installation or build process is required.

## Features

- Calculates network address, broadcast address, subnet mask, wildcard mask, first and last usable address, and usable host count.
- Shows IP and subnet mask in 32-bit binary, grouped into four octets with network/host bits highlighted.
- Live calculations as the IP or CIDR prefix changes.
- CIDR slider, dropdown, quick presets and example addresses.
- Input validation with clear error messages.
- Light and dark themes (preference is saved in local browser storage when available).
- Copy buttons for key calculated values.
- Responsive layout and short explanations for people learning subnetting.
- Special handling for `/31` point-to-point networks and `/32` single-address routes.

## Run locally

1. Download or clone this project.
2. Open `index.html` in a modern browser.
3. Enter an IPv4 address and choose a CIDR prefix. Results update automatically.

No server is required. For local development, you can also use VS Code's Live Server extension or run `python -m http.server 8000` from this folder and visit `http://localhost:8000`.

## Customize your links

Open `index.html` and find the footer links near the bottom:

- Replace `https://YOUR-PORTFOLIO-URL` with your portfolio URL.
- Replace `https://github.com/hailewudu/subneter` with your actual GitHub repository URL.

The portfolio and GitHub links are intentionally visible in the footer.

## Project structure

```text
ipv4-subnet-calculator/
├── index.html    # Page structure and content
├── styles.css    # Responsive layout, components and themes
├── script.js     # IPv4 parsing, subnet math, validation and interactions
└── README.md     # Documentation and usage
```

## Calculation notes

- IPv4 addresses are parsed as four decimal octets, each from 0 through 255.
- The CIDR prefix determines the 32-bit subnet mask.
- For prefixes `/0` through `/30`, the network and broadcast addresses are excluded from the conventional usable-host count.
- `/31` is treated as a two-address point-to-point network (RFC 3021 convention).
- `/32` is treated as one individual address/host route.
- The calculator classifies common private, loopback, link-local and multicast ranges for context; this label is informational and does not change the subnet calculation.

## Basic manual test checklist

1. `192.168.1.10/24` → network `192.168.1.0`, broadcast `192.168.1.255`, mask `255.255.255.0`, usable hosts `254`, first `192.168.1.1`, last `192.168.1.254`.
2. `10.0.0.25/8` → network `10.0.0.0`, broadcast `10.255.255.255`, usable hosts `16,777,214`.
3. `192.168.1.10/30` → network `192.168.1.8`, broadcast `192.168.1.11`, usable hosts `2`.
4. `192.168.1.10/31` → network `192.168.1.10`, broadcast `192.168.1.11`, usable hosts `2`.
5. `192.168.1.10/32` → network, first and last address all `192.168.1.10`, usable hosts `1`.
6. `300.1.1.1`, `192.168.1`, `192.168.1.1.1`, or alphabetic input should show a validation message and not crash.
7. Test the theme toggle, copy buttons, quick presets and narrow mobile layout.

