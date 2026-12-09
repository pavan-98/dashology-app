<p align="center">
  <img src="icon.svg" width="96" height="96" alt="Dashology's icon: a dash gauge with a navigation arrow for its needle">
</p>

<h1 align="center">Dashology</h1>

<p align="center"><strong>Google Maps turns, on your Kawasaki's dash.</strong></p>

<p align="center">
  <a href="https://dashology.vercel.app/download"><strong>Download the APK</strong></a> ·
  <a href="https://dashology.vercel.app">Website</a> ·
  <a href="https://dashology.vercel.app/#install">How to install</a> ·
  <a href="https://dashology.vercel.app/ios">iPhone</a> ·
  <a href="https://github.com/pavan-98/dashology-app/releases">All releases</a>
</p>

<p align="center">Free · Android 13 or newer · Updates itself</p>

<p align="center">On an iPhone (iOS 18 or newer): <a href="https://dashology.vercel.app/ios"><strong>Dashology for iPhone</strong></a>,
installed with your own free Apple ID through SideStore, AltStore or Sideloadly. It plans the route with Apple
Maps and shows the turns on the dash; its rides and backups open in the Android app too.</p>

<p align="center">
  <img src="img/ios-ride.webp" width="160" alt="A recorded ride on the iPhone: its track on Apple Maps and the ride's figures">
  <img src="img/ios-bike.webp" width="160" alt="The Bike tab on the iPhone: the bike's photo, the odometer, trips, fuel and range">
</p>

Dashology is an Android app for Kawasakis with a TFT dash. It mirrors Google Maps' turn-by-turn
directions onto the dash, records every ride with the bike's own data, and keeps a logbook of refuels,
the battery and maintenance. It talks to the dash directly, without Rideology or a Kawasaki account.

<p align="center">
  <img src="img/screen-home.webp" width="200" alt="Dashology's Home: connected to the dash, Google Maps' next turn, the bike's battery and fuel economy">
  <img src="img/screen-ride.webp" width="200" alt="A recorded ride: its track coloured by speed, distance, time, top speed, fuel economy and a speed chart">
  <img src="img/screen-bike.webp" width="200" alt="The Bike tab: the fuel gauge with the range and litres left, the odometer, battery voltage and coolant temperature">
  <img src="img/screen-rides.webp" width="200" alt="The rides list: kilometres this month, each ride with its distance and top speed, and your records">
</p>

<p align="center"><sub>Dashology with a Z900 connected. The rides and the bike's values in these pictures are samples.</sub></p>

## What it does

- 🧭 **Directions on the dash.** Start navigation in Google Maps and the arrow and the distance appear
  on the dash, with roundabout exits and highway ramps. The distance counts down smoothly with your
  speed, also in the last metres where Maps stops giving one. Keep left or keep right: pick the side you
  ride on in Settings, so roundabouts turn the right way.
- 🗺️ **Ride recording.** Once a second, the bike's own values with the phone's GPS track: a summary, the
  track on a map, charts of speed, revs and lean, the bends of the ride and your records. Export as
  Rideology's CSV or as GPX.
- 📊 **The bike's data.** The fuel gauge with the range and the litres left, the odometer and trips, battery
  voltage, temperatures, maintenance reminders and live values while you ride. When you park, Dashology
  remembers where the bike is.
- 🔧 **Settings on the bike.** Reads the ride settings and changes the riding mode, power, KTRC, quick
  shifter and shift lamp from the phone, each after a confirmation. Save your favourites as profiles.
- ⛽ **Logbook.** Refuels noticed at the pump with your fuel economy in km/L, L/100 km or MPG, the 12 V
  battery over time with a warning when it weakens, and a maintenance log with reminders of your own.
  Kilometres or miles, °C or °F: as in your country, or as you pick.
- 📸 **Share a ride.** A picture made for stories, posts or link previews: the track on a map or a plain
  background, your bike, and the figures you pick, in the order you pick them.
- 🔑 **Starts with the bike.** Switch the bike on and Dashology connects by itself, also with the phone
  locked. The dash also shows the phone's battery, your headset and incoming calls and messages.
- ☁️ **Backup.** One file in Google Drive or any folder you choose, updated after each ride. On a new
  phone, restore it from the first page and you're back where you were.

<p align="center">
  <img src="img/share-card.webp" width="240" alt="A share card: the ride's track, the bike, distance, top speed, max lean, riding time, average speed and fuel economy">
</p>

### Your data stays on your phone

No account, no advertising, no analytics and no server of its own. Rides, the bike's data and the
logbook stay on the phone. The only things fetched by default are the map pictures under a ride's track,
from OpenStreetMap, and you can switch them off.

### What it doesn't do

Route planning or navigation of its own (Google Maps does that), offline maps, curve or speed camera
warnings, spoken warnings, or languages other than English. Waze can't be read: it doesn't put the next
turn in its notification.

## Which bikes work

Any Kawasaki whose dash shows Rideology's turn-by-turn navigation (the BLE5 meter). Dashology asks the
dash what it can show and tells you if it can't show arrows. A model not listed here: "My bike isn't
listed" connects to it and shows what works, and you can use a photo of your own bike.

| Directions on the dash | Bike data; directions not yet confirmed | Not supported |
| --- | --- | --- |
| Z900 / Z900 SE (2025 and newer) | Z500 / Ninja 500 (2024 and newer) | Z900RS (analog dials) |
| Z1100 / Z1100 SE (2026 and newer) | KLX230 (2024 and newer) | Ninja 1100SX, Versys 1100, Z650 S, Ninja 650, Ninja H2 |
| Ninja ZX-10R / ZX-10RR (2026 and newer) | KLE500 (2026 and newer) | Other Rideology bikes of 2019–2024 (older meters) |
| | KLX300 / KLE650 (2027) | |

## Install

Dashology isn't on the Play Store: you install the APK once, and after that the app offers each new
version itself. **The [website](https://dashology.vercel.app/#install) walks through each step with
pictures.** In short:

1. **If Play Protect blocks it, pause Play Protect:** Play Store → your profile picture → Play Protect →
   ⚙ → turn off "Scan apps with Play Protect" → Pause. It turns itself back on the next day.
2. **Download and open the [APK](https://dashology.vercel.app/download)** on your phone. Allow installs
   from your browser when Android asks, then tap Install. If Play Protect shows *App scan recommended*,
   tap **More details**, then **Install without scanning**.
3. **Follow the welcome pages:** what Dashology does, your bike, each permission with its reason, and
   pairing. Anything you skip waits on Home in a *Finish setup* card.
4. **Close Rideology while you ride.** The bike talks to one app at a time; force-stop Rideology (the
   welcome page has a button for it). A bike paired in Rideology before works as it is.
5. **Allow notification access.** Dashology reads Google Maps' directions from its notification. Android
   greys the switch out for apps from a downloaded file: tap it once, then open Dashology's **App info**,
   tap ⋮ → **Allow restricted settings**, and turn the switch on. The app shows the same steps when it
   needs them.

**You need** an Android phone with Android 13 or newer, Google Maps (set to English for the best
results) and a supported Kawasaki with its TFT dash.

**Updates:** when you open Dashology it checks this repository's releases, at most every 6 hours, and
offers a new version with what changed; after Later, a banner on Home keeps it until you update. Updates
keep your rides and settings. What changed in each version: Settings → About → What's new in the app, or
the [changelog](https://dashology.vercel.app/#changelog).

## On the ride

The arrows come from Google Maps' navigation on your phone: Dashology passes Maps' next turn to the dash
while Maps is navigating.

1. **Switch the bike on.** Dashology connects by itself, or tap **Start Dashology** on Home.
2. **Start navigation in Google Maps** on the same phone: pick where you're going and tap **Start**.
   Opening Maps or looking at a route isn't enough; it has to be navigating. While Dashology waits, Home
   has an **Open Google Maps** button.
3. **Ride.** The arrow and the distance to the next turn show on the dash, and Home says *Google Maps
   connected · on the dash*. The phone can be locked; when Maps' navigation ends, the arrow leaves the
   dash.

## This repository

This repository holds Dashology's releases and its website, not the app's code:

- [Releases](https://github.com/pavan-98/dashology-app/releases): the APK of each version, which the
  website's download link and the app's updater read.
- `changelog.json`: what changed in each version, shown by the app when it offers an update and by the
  website.
- `index.html`, `style.css`, `app.js`, `img/`, `fonts/`: the website, served by Vercel at
  [dashology.vercel.app](https://dashology.vercel.app) (`vercel.json` sends `/download` to the latest
  release's APK).

The releases and the changelog are published here by the app's release workflow.

## Safety

Dashology is a riding aid, not a safety system. Directions can be late, missing or wrong. Always ride by
what you see on the road and keep your eyes on it. Use it at your own risk; there is no warranty.

Not affiliated with or endorsed by Kawasaki or Google. Kawasaki, Rideology, Google Maps and the model
names belong to their owners. Map data © OpenStreetMap contributors.

Dashology © 2026 Pavan Kalyan Neerukonda
