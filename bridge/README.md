# Adventurer 5M Pro → personal wiki

Dashboard: https://pelmeniicc-wiki.pelmeniicc.chatgpt.site/3d-printer

The website and bridge are implemented. Your actual printer has not yet been connected or hardware-tested. Live data and controls start only after the steps below. Nothing opens inbound printer ports or requires Docker, a new cloud account or a router change.

## Windows laptop: first setup

1. Download the Windows installer for **Node.js 24 LTS** from https://nodejs.org/en/download and install it. Open a new PowerShell window afterwards.
2. Extract `printer-bridge.zip` into `C:\PrinterBridge`. The folder should contain `package.json`, `.env.example`, `src`, `scripts` and this guide. Do not run it inside the ZIP or a browser preview.
3. Connect the laptop to the same home network as the printer. Power on the printer and enable its LAN mode and camera. Find the serial number and LAN CheckCode in the printer's network/device settings. Exact menu wording varies by firmware; use the values shown by your printer, not your FlashCloud account password. Do not post either value in chat.
4. Run these commands in PowerShell:

```powershell
cd C:\PrinterBridge
node --version
npm run setup
npm run doctor
npm run pair
```

`node --version` must show `v24.x`. There are **no third-party runtime dependencies**: `npm install` is unnecessary. `npm run setup` creates the private local `.env`. The known printer address `192.168.92.124` and 0.4 mm nozzle are prefilled; edit `.env` locally if the address has changed. The setup questions ask for the serial number, LAN CheckCode and the sliced-file folder.

`doctor` checks telemetry, temperatures, the TCP connection and an actual JPEG camera frame. It sends no heat, fan, job or motion commands. Read-only TCP diagnostics briefly request a printer control session and release it. If OrcaSlicer owns that session, TCP controls can remain unavailable while HTTP telemetry works.

5. Leave `npm run pair` running. Open the dashboard, choose **Sign in with ChatGPT** using the wiki owner's account, open **Laptop setup**, and enter the 12-character code displayed on the laptop. The code expires after 10 minutes. It is not the printer CheckCode.
6. After the laptop reports that it is paired, run:

```powershell
npm start
```

The website should show **Remote backend**, **Local bridge**, **Printer** and **Printer API** as Online. Camera health is independent. Allow up to 15 seconds for camera startup and up to 30 seconds for history synchronization. Use Ctrl+C to stop the bridge.

## Update an existing installation (Windows)

1. Download `printer-bridge.zip` instead of individual `.mjs` files. The dashboard's **Laptop setup → Download bridge** also downloads the ZIP in your web browser.
2. Stop the bridge with Ctrl+C (or stop its scheduled task if you installed automatic startup). This does not stop the printer's current print.
3. Extract the ZIP into the existing `C:\PrinterBridge` folder and replace program files. Do not delete the folder first: retain `.env`, `data` and `gcode`. The ZIP contains none of your private credentials or saved history and does not replace these folders.
4. Run `npm.cmd start`, or restart the scheduled task, then refresh the dashboard. Pairing is preserved. Version 1.1.0 includes the smoother camera relay and the corrected Orca capture script.

## Configuration

Open the local file with:

```powershell
notepad .env
```

| Variable | Value / purpose |
| --- | --- |
| `WIKI_URL` | `https://pelmeniicc-wiki.pelmeniicc.chatgpt.site` |
| `PRINTER_IP` | `192.168.92.124`; confirm this on the printer. Reserve the address in your router if it changes. |
| `FLASHFORGE_SERIAL` | Printer serial number; local only |
| `FLASHFORGE_CHECK_CODE` | LAN CheckCode; local only |
| `GCODE_DIR` | Folder of the exact files sent to the printer; default `./gcode` |
| `DATA_DIR` | Persistent history, telemetry and bridge credentials; default `./data` |
| `NOZZLE_DIAMETER` | `0.4`; explicitly labelled as configured if firmware does not report it |
| `ENABLE_TCP` | `true`; enables position diagnostics and the verified TCP temperature controls when available |
| `ENABLE_MOTION` | `false` initially; change to `true` locally to enable idle-only Home and jogging |
| `CAMERA_ENABLED` | `true`; `false` prevents the bridge from reading the camera |

Restart the bridge after editing `.env`. The pairing token is generated and stored automatically in `data/credentials.json`; never put it into frontend code. The server has `PRINTER_OWNER_EMAIL` configured for your existing wiki account. There is no cloud-side printer CheckCode or serial number to configure.

Keep `.env` and `data/credentials.json` private. On a shared Windows laptop, restrict this folder to your Windows account through **Properties → Security**. Revoke a lost laptop from **Laptop setup → Disconnect laptop** and pair again to rotate access. Pairing a replacement invalidates the previous bridge token. No token is sent to browser JavaScript.

## Make the real sliced model appear automatically

The stock API provides file names and thumbnails, but the researched API has no verified full-G-code download endpoint. The dashboard therefore uses a local retained copy of the exact sliced file. It does not intercept OrcaSlicer traffic, inspect arbitrary folders or modify the printer firmware.

**Reliable baseline:** export plain text `.gcode` from OrcaSlicer into `GCODE_DIR`, then send that same file to the printer. Use unique filenames for different slices; the filename must match the printer's reported current filename exactly, including case and extension. The bridge discovers it automatically; no website upload is needed. A model is matched by filename, not a printer-provided content checksum. Keep the exact version you actually sent.

**Automatic retention:** in OrcaSlicer's process settings, use the **Post-processing scripts** field under **Others** (enable Advanced/Expert visibility if needed). Add:

```text
"C:\Program Files\nodejs\node.exe" "C:\PrinterBridge\scripts\capture.mjs" --flashforge-3mf
```

Save this in the process preset you actually use, as the last post-processing script if others are configured. OrcaSlicer appends its generated G-code path. The script copies the bytes before upload, using `SLIC3R_PP_OUTPUT_NAME`. It accepts `.gcode.3mf` output names. With `--flashforge-3mf`, a `.gcode` output also gets a matching `.gcode.3mf` local copy for FlashForge uploads that append the wrapper suffix. This local copy retains the actual processed G-code, not a fabricated model or a new 3MF archive; the bridge recognizes its contents automatically. Keep the upload filename unchanged and use unique names for different slices. Check the first print: the copied name in `gcode` must equal the dashboard's current filename. If your Orca version does not supply that final name, export the file directly into the watched folder instead. This integration has not been tested against your installed OrcaSlicer version.

If OrcaSlicer runs on another PC or Mac, the laptop cannot see that computer's private folders automatically. Use a shared folder mounted on both computers and set `GCODE_DIR` to it, or run this bridge on the same computer as OrcaSlicer. Install Node.js and copy the capture script plus `.env` on the slicer computer for the post-processing method; its `.env` only needs `GCODE_DIR`, never the printer credentials. Do not expose the shared folder to the internet. Avoid sleeping either computer during file copying.

Supported: plain G-code and sliced single-plate `.3mf` containing one `.gcode` member. Unsliced 3MF, binary G-code, G18/G19 arcs, R-format arcs and non-planar toolpaths are rejected rather than drawn incorrectly. Disable arc fitting if an unsupported arc format is used. G0/G1, XY I/J arcs, absolute/relative extrusion, G92 coordinate resets and Z hops are handled. The input limit is 150 MB; the preview is capped at 150,000 segments and clearly labelled if sampled. Parsing happens in a background worker. It does not alter the printing file.

**Model** shows extrusion ribbons derived from the real moves; **Toolpath** shows the same moves as lines. Drag to rotate, scroll/pinch to zoom, use Fit or Reset. Printed sections are blue, the active layer amber and future sections translucent grey. Layer matching uses the reported layer only when totals agree; otherwise a fresh Z coordinate can give a labelled estimate. Without trustworthy alignment, the full model stays grey. This is layer-level progress, not exact nozzle tracking within a layer. Browsers without WebGL use a labelled compatibility renderer that projects the same 3D G-code coordinates and retains rotation/zoom; large models are sampled in that fallback.

## Verify controls safely

Keep the laptop console open and watch the physical printer during the initial checks.

1. Confirm displayed nozzle and bed temperatures agree with the printer screen. A missing field says Unavailable.
2. Check the camera image against the printer; it relays timed batches of original JPEG frames, targeting up to 15 fps while the dashboard is open. The overlay reports the displayed frame rate. There is a few seconds of buffering; camera speed, image size and available upload/download bandwidth can lower the rate. This is buffered playback, not a zero-delay direct LAN stream.
3. Toggle the light. The command should show **Acknowledged by printer**, followed by the corresponding telemetry state. An acknowledgement is not proof of physical movement or temperature reached.
4. With an idle, attended printer, test a suitable bed target and set it back to 0 afterwards. Temperature commands are clamped by validation to integer 0–280 °C nozzle and 0–110 °C bed. Use normal material-appropriate values.
5. Check Internal/Exhaust/Off filtration if the printer advertises it. Those are on/off modes, not independent percentage controls.
6. During an expendable test print, verify Pause and Resume. Cancel always opens a confirmation and cannot be undone. Do not cancel a valuable print just to test the dashboard.
7. Speed is restricted to 50–150% while printing. Part cooling is blocked for the initial layers. The combined FlashForge command preserves other known speed/fan/Z-offset values; if any required value is missing, these controls remain disabled.
8. To test motion, first clear the build plate and set `ENABLE_MOTION=true` locally. Restart the bridge, wait for an idle/ready state, click Home and confirm the area is clear. Then test 0.1 mm, followed by 1 mm. Jogging requires fresh coordinates and homing during this bridge session. Heating, printing, paused, busy, error and unknown states lock motion. Travel is bounded to 0–220 mm, at conservative feed rates. A lost connection invalidates the homing state.

Commands are authenticated, validated at both ends, expire before execution and are never automatically replayed after an uncertain outcome. The browser cannot submit raw G-code. If a command is **Unknown**, inspect the printer before trying again. Remote control does not replace supervising a physical printer.

## Start automatically on Windows

First verify that `npm start` works, then stop the manual instance with Ctrl+C. In PowerShell:

```powershell
cd C:\PrinterBridge
powershell -ExecutionPolicy Bypass -File .\scripts\install-startup.ps1
Start-ScheduledTask -TaskName "Pelmeniicc Printer Bridge"
Get-ScheduledTask -TaskName "Pelmeniicc Printer Bridge" | Get-ScheduledTaskInfo
```

The execution-policy flag applies only to this invocation; it does not change your system-wide policy. Review the included script if desired. The task runs with your normal Windows account at sign-in, without administrator privileges. It restarts on failure, does not start a second copy, and depends on you being signed in. Use the Windows Task Scheduler to view its status. This startup script was reviewed but cannot be executed on this Linux workspace.

Keep the laptop plugged in. Under Windows **Settings → System → Power & battery → Screen, sleep & hibernate timeouts**, prevent sleep while plugged in. Menu wording can vary by Windows version. The screen may turn off. If closing the lid makes it sleep, leave it open or set the plugged-in lid action in **Control Panel → Hardware and Sound → Power Options → Choose what closing the lid does**. Keep its vents clear.

To stop and remove the startup task:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\remove-startup.ps1
```

A stale process lock is recovered after a crash when its old process no longer exists. If the lock remains, confirm no other bridge is running before deleting `data\bridge.lock`.

## macOS / Linux alternative

The bridge also runs on Node.js 24 for macOS/Linux:

```bash
cd /path/to/PrinterBridge
npm run setup
npm run doctor
npm run pair
npm start
```

Use your operating system's login/startup service if this is the actual spare laptop OS. The included automatic-start helper targets Windows; Windows was assumed from this session's device context, not confirmed as the spare laptop's OS.

## Data and connection behaviour

- Telemetry: approximately every 2 seconds, with non-overlapping polls. TCP contention may slow a cycle. Values become stale after 8 seconds and the bridge offline after 10 seconds without a heartbeat. Ordinary outages reconnect automatically.
- Camera: demand-driven original JPEG frames, no transcoding, capped at 15 fps. A rolling 2.2-second batch (maximum 32 frames / 8 MB) is uploaded at most once per 1.1 seconds plus request time. The browser deduplicates overlapping batches, preserves frame timing and drops older queued frames when falling behind. This respects the hosting object write limit while delivering smoother motion. A stalled/disabled camera does not mark printer telemetry offline. Older bridges fall back to snapshots with an update notice. The bridge logs camera-reader and upload errors instead of hiding them.
- Temperatures: rolling 2-hour/3,600-sample maximum; 5 min, 30 min and Full views. Disconnected gaps are not drawn as continuous measurements.
- Print history: up to 1,000 observed jobs in atomic local JSON, synchronized to private remote storage. Preserve `data` across updates. Starts reconstructed from printer elapsed time are labelled estimates. Missed terminal states are Unknown, not assumed completed. History from before installation is not invented or backfilled.
- Filament length and weight: whole-job slicer estimates when metadata exists. They are not weighed material consumption for failed/cancelled jobs. History thumbnails are not implemented; history shows the job metadata.
- XYZ: read via M114 when the TCP connection is available. No fabricated nozzle motion.
- TVOC: raw value only when firmware provides it; no invented unit or chamber temperature.
- Models: a single current model is cached remotely, with a content hash, and fetched only when that hash changes. The parser uses a local worker thread so it does not block telemetry. If the current file cannot be matched, monitoring still works.
- Relay uses the wiki's existing authenticated HTTP backend, D1 for small live state/short-lived command records, and R2 for the current camera frame/model and history snapshot. There is no external relay subscription or inbound tunnel. High-rate camera storage traffic occurs only while the dashboard is viewed; hosting limits can still apply.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Bridge offline | Laptop awake; bridge running; internet connection; `npm run pair` completed |
| Printer API unavailable | Correct `PRINTER_IP`; same LAN; LAN mode enabled; current serial and CheckCode in `.env`; no guest-network/client isolation |
| TCP / temperatures / motion unavailable | OrcaSlicer or another app may own the TCP session. Close that device connection and retry. The bridge never forces another client out. |
| Camera unavailable | Enable camera on printer. `npm run doctor` must receive a JPEG frame. Telemetry can still work. |
| No model | Exact same filename/version in `GCODE_DIR`; plain `.gcode` or single-plate sliced 3MF; inspect bridge console for parser errors |
| Stale telemetry | Printer reboot, weak LAN, sleeping laptop or stalled process; controls stay locked until fresh samples return |
| Sign-in denied | Use the wiki owner's ChatGPT account. The rest of the wiki remains public. |
| Pairing expired | Run `npm run pair` again and enter the new code within 10 minutes |
| Unknown command result | Inspect the physical printer before sending another command |

## Verification and protocol sources

Implemented against the FlashForge protocol documented and exercised by the open-source `GhostTypes/ff-5mp-api-ts` project, inspected at commit `385cb19fff17e5c4db519c725378fcc57d4a4ac6`:

- https://developers.cloudflare.com/r2/platform/limits/ (camera batches respect the one-write-per-second limit for each object)
- https://github.com/GhostTypes/ff-5mp-api-ts/blob/main/docs/protocols.md
- https://github.com/GhostTypes/ff-5mp-api-ts/blob/main/src/api/controls/Control.ts
- https://github.com/GhostTypes/ff-5mp-api-ts/blob/main/src/models/MachineInfo.ts
- https://github.com/GhostTypes/ff-5mp-api-ts/blob/main/src/tcpapi/client/GCodeController.ts

The bridge uses its own narrow adapter, rather than importing the SDK's broad controls and verbose credential-bearing request logs. Protocol behaviour can vary by firmware. End-to-end verification with your physical printer, actual CheckCode, camera and OrcaSlicer remains the final setup step.

Run local bridge checks without printer access:

```powershell
npm test
```

## Preview update 1.2.0

The preview keeps continuous extrusion paths, simplifies bends within 0.02 mm, and reads Orca layer-change markers so startup purge lines do not shift the displayed layer. The bed follows the sliced file’s printable area; centred coordinates use a centred 220 mm bed when that metadata is absent. Toolpath view shows printed and active layers by default; enable **Future layers** for the rest. Layer-level highlighting does not claim an exact nozzle position within a layer.

A zero remaining-time report during a print is treated as unavailable. When the matched G-code contains a duration, the dashboard uses it minus elapsed time and labels it **local G-code estimate**. An exhausted estimate stays unavailable rather than displaying a false completion time.

To update, stop the bridge with Ctrl+C, extract the new package over the existing folder, preserving `.env`, `data` and `gcode`, then run `npm.cmd start`. No re-pairing or re-slicing is required for existing retained files. Stopping the bridge does not stop the printer.

## Connection update 1.2.1

The bridge keeps at least 1.1 seconds between polling cycles even after slow requests, honours HTTP 429 Retry-After delays across relay uploads, and reports model-upload failures in the terminal. Update over the existing folder and restart; keep your configuration, pairing data and G-code files.

## Large-file update 1.2.2

Previews support up to 2,000,000 simplified extrusion segments and use lossless gzip compression during upload. Geometry stays continuous; no layers or individual segments are sampled away. Files that fail parsing are retried only after their size or modification time changes, or the bridge restarts. This avoids repeatedly parsing an unchanged failing file. Large files use more PC and browser memory.
