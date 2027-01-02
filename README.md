# Sketch Quest

A drawing practice app built around guided sessions, with streaks, badges, 3D models to draw from, a gesture timer, and a scanner that saves your drawings to Google Drive.

- App: https://johnreylingad.github.io/sketch-quest/
- Works on PC and phone. On a phone, open it in the browser and choose **Add to Home Screen** to install it like an app.

Plain HTML and JavaScript with no build step. Progress is saved in the browser, backed up to Google Drive when you connect it, and can also be moved between devices with the progress code in Settings.

## What's in it

The app has three tabs, and Settings is the gear icon. On a phone the tabs are at the bottom of the screen.

- **Draw:** your next guided session, your streak and your stage. Below it are quick options (free practice, gesture timer, random prompt and your own photo) and the list of all sessions. Every session is open, and the app suggests the next one.
- **Library:** Models, References and Book.
- **My work:** Gallery, Stats and Badges.

In more detail:

- **Streaks:** draw on any day to keep the streak going. You start with 1 streak freeze and earn another every 7 days in a row (you can hold up to 2). A freeze is used automatically when you miss a day.
- **Guided sessions:** constructive drawing for product sketching and interior perspective, in 30 minutes or an hour. Draw each step on paper, reveal it to check yourself, then draw the same thing from other angles and match them by turning and tilting the object through a full 360°. There are six: milk carton, bedside table, one-point room, armchair, mug and a living room corner in two-point perspective. They belong to four stages: boxes, ellipses, rooms and curved forms (no sessions yet). Page links open your own copy of *How to Draw* from the Book page. A session in progress is kept for 12 hours on the device.
- **Warm-ups:** each guided session starts with drills that prepare you for that object. When you save, you can mark what slipped, and the next warm-up starts with a drill for it.
- **Your own photo:** free practice with a product or room checklist instead of steps.
- **Models:** a library of 3D objects to draw from, searchable by name or tag. Open one fullscreen and drag in any direction to turn it, also from straight above, below or upside down. At steep angles the verticals converge, which is three-point perspective. Zoom by pinching, scrolling or with the buttons, and slide with two fingers or Shift and a drag. Zoom only enlarges the picture, so the perspective stays the same. **Horizon line** shows your eye level. **Use in exercise** makes that view the reference for free practice or a checklist session, and the session counts toward your streak. To add an object, add one entry to `LIST` in `model-shapes.js`.
- **Random prompt:** about 210 objects, scenes and buildings, rated from 1 to 5 stars, each with a twist ("from below", "in 2-point perspective", "with cast shadows"). "For my level" gets harder as you finish guided sessions.
- **Gesture timer:** timed poses from your reference photos, all of them or one folder. You can also use photos on the device or built-in mannequin poses. At the end you tick the ones you drew, and only those count.
- **References:** your own reference photos, uploaded in the app or read from a shared Google Drive folder. The app suggests tags for each picture, you fix them, and then you filter by tag and start a gesture (30s to 2 min), short (5 to 15 min) or long (30 min or more) session in random order. At the end you tick the pictures you drew, so skipped ones don't count. Each picture keeps count of how many times you've drawn it.
- **Presets:** on References, tap a preset to start a whole session with the pictures showing, like ten 30 second poses or a half-hour class that goes from 30 seconds up to 10 minutes. Make your own with **New preset**, with or without fixed filters. Your presets sync between devices.
- **Test mode:** turn it on in Settings to try any feature without it counting. Nothing you do is saved, and Google Drive is paused. **Leave** in the yellow bar brings everything back as it was.
- **Book:** read your own PDF in the app while you practice. See [Book](#book).
- **Gallery:** your scans and uploaded drawings, with side by side comparison (Day 1 vs today). Drawings scanned on one device show up on your others through Google Drive.
- **Uploading images:** on References and Gallery, tap **Upload images** or drag files or a whole folder onto the page. In the Gallery, each drawing is dated by its file.
- **Scanner:** take a photo of your page. The app finds the paper, lets you drag the corners, straightens it, and cleans the lighting. It works best with the paper on a darker table.

## Google Drive setup

This is a one-time setup of about 10 minutes. It's free. You make a Google "client ID" that lets this app ask for permission to save files in your Drive.

1. Go to https://console.cloud.google.com/ and sign in with the Google account whose Drive you want to use.
2. Create a project: click the project picker at the top, then **New project**. Name it `Sketch Quest` and click **Create**. Make sure it is selected.
3. Turn on the Drive API: open https://console.cloud.google.com/apis/library/drive.googleapis.com and click **Enable**.
4. Set up the consent screen: go to **APIs & Services > OAuth consent screen** (it may be called **Google Auth Platform > Branding**). Click **Get started**.
   - App name: `Sketch Quest`. Support email: your email.
   - Audience: **External**.
   - Contact email: your email. Agree and click **Create**.
5. Add yourself as a test user: go to **Audience** (or **OAuth consent screen > Test users**) and add your own Gmail address under **Test users**.
6. Create the client ID: go to **Clients** (or **APIs & Services > Credentials > Create credentials > OAuth client ID**).
   - Application type: **Web application**. Name: `Sketch Quest web`.
   - Under **Authorized JavaScript origins**, add `https://johnreylingad.github.io`
   - Leave redirect URIs empty. Click **Create**.
7. Copy the **Client ID**. It ends in `.apps.googleusercontent.com`.
8. Open Sketch Quest, go to **Settings > Google Drive**, paste the client ID, tap **Save client ID**, then **Connect Google Drive** and allow access. Do this on each device (phone and PC).

Notes:
- While the app is in "Testing" mode, Google shows a warning screen ("Google hasn't verified this app"). That's expected for your own app. Click **Continue**.
- The app only asks for the `drive.file` permission, so it can only see the files and the `Sketch Quest` folder it created, not the rest of your Drive.
- Google's sign-in lasts about an hour. After that, new scans wait on the device (shown with a cloud icon in the Gallery) until you tap **Connect** or **Upload pending scans** in Settings, or **Check Drive** in the Gallery. Your progress also syncs whenever you're connected.
- Progress from all your devices is combined automatically, so sessions drawn on the phone and on the PC both count. Timer and sound settings stay separate on each device.
- While you're connected, the Gallery also brings in drawings you scanned on other devices. Use the same Google account and the same client ID on each one.
- Drawings are saved in `Sketch Quest/Sketches` in your Drive. The app makes that folder itself. It can't see a folder you make by hand.
- Deleting a drawing removes it from that device only. It stays on Google Drive and on your other devices, and the Gallery has a link to bring it back.

## Reference photos

The simplest way is **Upload images** on the References page. With Google Drive connected, the pictures are saved in `Sketch Quest/Reference uploads` and show up on your other devices. Drop a folder, or use **Upload a folder** on a PC, and its name is kept. That folder is private: it isn't shared by link. Deleting one of these pictures in the app removes it from all your devices and puts the Drive copy in the trash.

The app can't upload into a folder you made by hand, because it only has access to files it created. Such a folder can still be shown in the same library, as described next.

Each folder shows up as a group at the top of the library, both for uploads and for folders inside your shared Drive folder. Open one to see, filter or draw only its pictures. Folders inside folders work too. Zip files aren't read, so extract them first.

Open a folder and tap **Rename** to change its name. For folders you added in the app, the folder in Google Drive and your other devices follow. The app can only read your shared folder, so a new name for a folder there shows in the app on all your devices while Google Drive keeps the old one.

To organize the library, move pictures and folders around. Open a folder and tap **Move**, or tap **Select**, pick pictures and tap **Move**. A single picture also has a **Move** button when you open it. On a computer you can drag a picture, a selection or a folder onto another folder instead. Tags, favorites and drawn counts stay with each picture. What you added in the app moves in Google Drive too (right away, or the next time you're connected). Moving single pictures out of a folder can leave an empty folder behind in Drive, because the app can't tell whether you keep other files there. The app can only read your shared folder, so moves there show in the app on all your devices while Google Drive stays as it was. A picture you add to that Drive folder later shows up under its Drive folder.

Tap **Folders** or **Pictures** to minimize that section. Each device remembers what you left closed.

Pictures you already have are skipped when you add images, even under another name, in another folder, or resized. If a skipped picture only looks the same, the app shows it next to yours and you can add it anyway. **Find duplicates**, just above the pictures in References, looks for copies already in the library. You choose which copy to keep, and it gets the tags, favorite and drawn counts of the others. Copies added in the app are deleted (Google Drive keeps them in its trash for 30 days). Copies in the shared folder are only hidden in the app.

## Book

Open **Book** and choose a PDF from your phone or PC. The PDF stays on your device: it isn't uploaded, synced or part of this repository. Add it once on each device.

- **Available offline** keeps a copy in this browser, so the book opens without internet and without choosing it again. Turn it on while you're online, on the live app. Turn it off to remove the copy. If the device runs low on space, the browser may clear the copy. The app then asks for the PDF again and still remembers your page.
- The app remembers your last page on each device.
- If the PDF is *How to Draw* by Scott Robertson and Thomas Bertling (the 210 page version), the app shows shortcuts to five practice stages and uses the page numbers printed in the book.
- Swipe or use the arrow keys to turn pages. Pinch, or use + and -, to zoom.

Pages are drawn by [PDF.js](https://mozilla.github.io/pdf.js/) 6.5.438 (Apache 2.0), copied into `pdfjs/` so it works offline.

## Reference photos setup

This is optional. It connects a shared Drive folder, which is handy when you already have many pictures there. It takes about 5 minutes. Use the same Google Cloud project as above. If you skipped that part, do its steps 1 to 3 first.

**Share the folder**

1. In Google Drive, make a folder called `References` inside `Sketch Quest` (any folder works) and upload your pictures to it. Folders inside it are read too.
2. Right-click `References` and choose **Share > Share**. Under **General access**, pick **Anyone with the link** and leave it on **Viewer**. Do this for `References` only, not for `Sketch Quest`.
3. Click **Copy link**.

**Make the key**

4. Open https://console.cloud.google.com/apis/credentials and check that your `Sketch Quest` project is selected.
5. Click **Create credentials > API key**. Name it `Sketch Quest references`.
6. Under **API restrictions**, choose **Restrict key** and tick only **Google Drive API**.
7. Under **Application restrictions**, choose **Websites** and add `https://johnreylingad.github.io/*`
8. Click **Create** (or **Save**) and copy the key.

**Connect the app**

9. Open Sketch Quest, go to **References**, paste the folder link and the key, and tap **Connect folder**. Do this once on each device. A new key can take a few minutes to start working.

New pictures you add to the folder show up the next time you open the app, or when you tap **Check for new**.

Notes:
- Anyone who has the shared folder's link can see the pictures in it, so don't put personal photos there. The link and key are saved only in your browser. They are not in this repository, in your progress code or in the synced files.
- Tags are suggested on your device. No picture is sent to an AI service. The first time, the app downloads a picture model (about 30 MB), and the first search for a new tag downloads its text half (about 45 MB more). Both come from Hugging Face and jsDelivr and stay in the browser's cache.
- Suggestions are a starting point. Subjects like animals, food, vehicles and rooms are fairly reliable. Poses, clothing and light need more fixing.
- **Reset drawn counts**, just above the pictures in References and in Settings, sets every picture back to "Never drawn" on all your synced devices. Pictures, tags, favorites and presets stay, and so do your streak and stats.
- Tags, favorites, presets and drawn counts sync through a file in your `Sketch Quest` folder while you're connected to Google Drive in Settings.

The picture model is Apple's MobileCLIP-S0, converted by Xenova: https://huggingface.co/Xenova/mobileclip_s0. The tag phrases are in `ref-tags.js`, and `tools/build-vectors.html` rebuilds `ref-vectors.js` after you change them.
