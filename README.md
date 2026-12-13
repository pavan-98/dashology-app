<p align="center">
  <img src="icon.svg" width="96" height="96" alt="Dashology's icon: a dash gauge with a navigation arrow for its needle">
</p>

<h1 align="center">Dashology</h1>

<p align="center"><strong>Turn-by-turn, on your Kawasaki's dash. For Android and iPhone.</strong></p>

<p align="center">
  <a href="https://dashology.vercel.app/download"><strong>Android: download the APK</strong></a> ·
  <a href="https://dashology.vercel.app/#iphone"><strong>iPhone</strong></a> ·
  <a href="https://dashology.vercel.app">Website</a> ·
  <a href="https://dashology.vercel.app/#install">How to install</a> ·
  <a href="https://github.com/pavan-98/dashology-app/releases">All releases</a>
</p>

<p align="center">Free · Android 13 or newer, or iOS 18 or newer</p>

Dashology is an app for Kawasakis with a TFT dash. It puts the next turn on the dash, records every ride
with the bike's own data, and keeps a logbook of refuels, the battery and maintenance. It talks to the dash
directly, without Rideology or a Kawasaki account.

- **Android:** the arrows come from Google Maps' navigation, or from Dashology's own navigation on
  offline maps (beta). Installed from the APK; it updates itself.
- **iPhone:** Dashology plans the route itself with Apple Maps, with spoken turns and a Live Activity on
  the Lock Screen. Installed with your own free Apple ID through SideStore, AltStore or Sideloadly.

The two apps have their own versions and changelogs; rides and backups move between them.

<p align="center">
  <img src="img/screen-home.webp" width="200" alt="Dashology's Home on Android: connected to the dash, Google Maps' next turn, the bike's battery and fuel economy">
  <img src="img/screen-ride.webp" width="200" alt="A recorded ride on Android: its track coloured by speed, distance, time, top speed, fuel economy and a speed chart">
  <img src="img/ios-ride.webp" width="200" alt="A recorded ride on the iPhone: its track on Apple Maps and the ride's figures">
  <img src="img/ios-live.webp" width="200" alt="Dashology's Live Activity on the iPhone's Lock Screen: the next turn, the arrival time and the bike's range">
</p>

<p align="center"><sub>Dashology with a Z900 connected, on Android (left) and iPhone (right). The rides and the bike's values in these pictures are samples.</sub></p>

## What it does

- 🧭 **Directions on the dash.** The arrow and the distance to the next turn, with roundabout exits and
  highway ramps. On Android from Google Maps' navigation, counted down smoothly with your speed, or from
  Dashology's own navigation (beta) on maps downloaded once, with no mobile data on the ride; on the
  iPhone planned in the app with Apple Maps (search or drop a pin, pick a route, hear the turns if you
  like). Keep left or keep right: pick the side you ride on in Settings, so roundabouts turn the right way.
- 🗺️ **Ride recording.** Once a second, the bike's own values with the phone's GPS track: a summary, the
  track on a map, charts of speed, revs and lean, the bends of the ride and your records. Export as GPX,
  or on Android also as Rideology's CSV.
- 📊 **The bike's data.** The fuel gauge with the range and the litres left, the odometer and trips, battery
  voltage, temperatures, maintenance reminders and live values while you ride. When you park, Dashology
  remembers where the bike is.
- 🔧 **Settings on the bike.** Reads the ride settings and changes the riding mode, power, KTRC, quick
  shifter and shift lamp from the phone, each after a confirmation. Save your favourites as profiles.
- ⛽ **Logbook.** Refuels noticed at the pump with your fuel economy in km/L, L/100 km or MPG, the 12 V
  battery over time with a warning when it weakens, and a maintenance log with reminders of your own.
  Kilometres or miles, °C or °F: as in your country, or as you pick.
- 📸 **Share a ride.** A picture made for stories, posts or link previews: the track on a map or a plain
  background, your bike, and the figures you pick, in the order you pick them. On Android also your
  bike's own name and look, and your ride's data (speed, lean, revs or throttle) in place of the track.
- 🔑 **Starts with the bike.** Switch the bike on and Dashology connects by itself, also with the phone
  locked. The dash shows the phone's battery and incoming calls (on Android also your headset and
  messages). On the iPhone, a Live Activity keeps the next turn and the bike's range on the Lock Screen and on an
  Apple Watch.
- ☁️ **Backup.** One file in Google Drive, iCloud Drive or any folder you choose, updated after each ride.
  On a new phone, Android or iPhone, restore it from the first page and you're back where you were.

<p align="center">
  <img src="img/share-card.webp" width="240" alt="A share card: the ride's track, the bike, distance, top speed, max lean, riding time, average speed and fuel economy">
</p>

### Your data stays on your phone

No account, no advertising, no analytics and no server of its own. Rides, the bike's data and the
logbook stay on the phone. On Android, the map pictures under a ride's track come from OpenStreetMap, and
you can switch them off; offline maps come from Geofabrik, place search from Android's or
OpenStreetMap's, and a route planned online where no map is downloaded from OpenStreetMap's routing server
(only the start and destination), each only once you allow it; on the iPhone the maps are Apple's, and a destination you search for goes to
Apple Maps to plan the route. Both apps check this site for new versions.

### What it doesn't do

Curve or speed camera warnings, or languages other than English. On Android, Waze can't be read: it
doesn't put the next turn in its notification. On the iPhone,
apps can't read Google Maps, so Dashology plans the route with Apple Maps, and the dash shows no message
icon.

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

## Install on Android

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

## On the ride with Android

The arrows come from Google Maps' navigation on your phone: Dashology passes Maps' next turn to the dash
while Maps is navigating. Or let Dashology navigate by itself (beta): download your region once in
Navigate, pick where you're going and tap **Go**; its turns then take the dash.

1. **Switch the bike on.** Dashology connects by itself, or tap **Start Dashology** on Home.
2. **Start navigation in Google Maps** on the same phone: pick where you're going and tap **Start**.
   Opening Maps or looking at a route isn't enough; it has to be navigating. While Dashology waits, Home
   has an **Open Google Maps** button.
3. **Ride.** The arrow and the distance to the next turn show on the dash, and Home says *Google Maps
   connected · on the dash*. The phone can be locked; when Maps' navigation ends, the arrow leaves the
   dash.

## Install on an iPhone

Dashology isn't on the App Store. An iPhone runs it once it is signed with an Apple ID (a free one will
do), and a signing app signs it with yours. You need a computer once. **The
[website](https://dashology.vercel.app/#iphone) has every step and what to do when one fails.** In short:

1. **Get ready:** an iPhone with iOS 18 or newer and a passcode, a computer (Windows, Mac or Linux) with
   the cable, a free Apple ID. On Windows, iTunes and iCloud from Apple's website, not the Microsoft Store.
2. **Put a signing app on the iPhone.** [SideStore](https://docs.sidestore.io) (recommended): install
   LocalDevVPN from the App Store and connect it, then install SideStore from the computer with
   [iloader](https://iloader.app). Or [AltStore](https://faq.altstore.io) with AltServer on the computer,
   or [Sideloadly](https://sideloadly.io), which installs Dashology's IPA directly.
3. **Turn on Developer Mode.** The switch only appears once an app signed with your Apple ID is on the
   iPhone: Settings → Privacy & Security → Developer Mode → on → Restart, then Turn On after the restart.
4. **Trust your Apple ID** if iOS says *Untrusted Developer*: Settings → General → VPN & Device
   Management → your Apple ID → Trust.
5. **Add Dashology:** in SideStore or AltStore add the source `https://dashology.vercel.app/altstore.json`
   (Sources → +) and install it from there, so updates show up; or install the IPA from the
   [releases](https://github.com/pavan-98/dashology-app/releases) (tagged `ios-v…`). Keep its extensions:
   the Live Activity is one.
6. **Open Dashology** and follow the welcome pages; pair the bike with the dash's Bluetooth pairing screen
   open. A backup from the Android app can be restored on the first page.

**Every 7 days** the app has to be refreshed: SideStore does it on the iPhone with LocalDevVPN connected on
Wi-Fi (or tap Refresh All in My Apps), AltStore while AltServer runs on your computer on the same Wi-Fi,
Sideloadly when the computer is on with it running. Refreshing and updating keep your rides; deleting the
app deletes them. A free Apple ID runs 3 such apps at a time and makes 10 app IDs a week (Dashology uses 2).

**Updates:** Dashology checks this site at most every 6 hours; when a new version is out, Home shows a
banner, and tapping it shows what changed, with Update and Close. Update opens
[dashology.vercel.app/ios-update](https://dashology.vercel.app/ios-update): the newest IPA, how to install it
over the one you have (SideStore, AltStore or Sideloadly, with the same Apple ID) and the changelog.

**On the ride:** pick a destination in Navigate (search, a recent place, or press and hold the map), choose
a route and tap Go. The turns go to the dash and can be spoken; the Live Activity shows the next turn on
the Lock Screen. If you swipe Dashology away, open it again before the ride.

## This repository

This repository holds Dashology's releases and its website, not the app's code:

- [Releases](https://github.com/pavan-98/dashology-app/releases): the Android APK of each version (tagged
  `v…`, the latest release) and the iPhone IPA (tagged `ios-v…`, never marked latest), which the website's
  download links and the apps' updaters read.
- `changelog.json` (Android) and `changelog-ios.json` (iPhone): what changed in each version of each app,
  shown by the apps and by the website.
- `altstore.json`: the source SideStore and AltStore install and update the iPhone app from.
- `planned.json`: the planned features (title, text, platforms `android` / `ios`), shown in the home page's
  "Planned features" section and built into both apps (Settings → About → Planned features).
- `index.html`, `ios-update.html`, `style.css`, `app.js`, `img/`, `fonts/`: the website, served by Vercel at
  [dashology.vercel.app](https://dashology.vercel.app) (`vercel.json` sends `/download` to the latest
  APK, `/download/ios` to the newest IPA, `/ios` to the iPhone tabs, and `/install/android` and
  `/install/iphone`, the links to share, to that phone's install steps). `/ios-update` is the iPhone
  app's update page, where its update sheet leads.
- `beta/` (`index.html` is the page): the iPhone app's test builds before its first release (the alphas
  until 2026-12-13, the beta since). The page ([dashology.vercel.app/beta](https://dashology.vercel.app/beta),
  linked from the beta banner at the top of the home and update pages; `/alpha` leads there) offers the
  newest build with install and update steps, a form to report problems, and the builds' changes;
  `beta/beta.json` lists the builds (newest first, only the newest with its file; test builds of the app
  read it to offer a newer one), and `/download/ios-beta` (and the old `/download/ios-alpha`) serves the
  newest. The builds' changes also show, without a download, in the iPhone changelog on the home and
  update pages. `alpha/alpha.json` is the list as it stood at the first beta, kept for the alpha builds,
  which read it there and find the beta in it; remove it once no tester is on an alpha.
- `404.html`: the page for addresses that don't exist.
- `glass.js`: Liquid Glass on the website's buttons, chips and Android / iPhone tabs, and the page turn of
  the download buttons, built from `glass/` (React
  and files of the [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) kit, MIT; see
  `glass/README.md`). The pages stay plain HTML; without WebGL2 or with reduced motion they keep their CSS look.
- For search engines and AI assistants: `robots.txt` (everyone may read the site, `/api/` excepted),
  `sitemap.xml` (the home and update pages), `llms.txt` (the facts about Dashology in plain text, for
  AI assistants), and structured data in `index.html` (the apps and the questions, schema.org JSON-LD)
  next to its visible "Questions" section. The beta page and the API answer with `noindex`.
- Visits are counted with Vercel Web Analytics (Vercel → the project → Analytics): each page loads
  `/_vercel/insights/script.js`; no cookies. The footer says so.
- `api/feedback.js` (with `package.json`): the forms (ideas and feedback on the home page, problems on the
  beta page, form `beta-release`; `alpha-release` was its name before) post here, and each message is kept as a JSON file in the private Vercel Blob store
  `dashology-feedback` (Vercel → Storage), under `feedback/<form>/<date>/`. Only what the form asks for
  is kept.

The releases, the changelogs, the planned features and the AltStore source are published here by the apps'
release workflow.

## Safety

Dashology is a riding aid, not a safety system. Directions can be late, missing or wrong. Always ride by
what you see on the road and keep your eyes on it. Use it at your own risk; there is no warranty.

Not affiliated with or endorsed by Kawasaki, Google or Apple. Kawasaki, Rideology, Google Maps, Apple
Maps, iPhone and the model names belong to their owners. Map data © OpenStreetMap contributors.

Dashology © 2026 Pavan Kalyan Neerukonda
