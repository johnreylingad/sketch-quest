# Sketch Quest

A daily drawing practice app with streaks, a 36-week journey (with an architecture track), a gesture timer, badges, and a scanner that saves your drawings to Google Drive.

- App: https://johnreylingad.github.io/sketch-quest/
- Works on PC and phone. On a phone, open it in the browser and choose **Add to Home Screen** to install it like an app.

Plain HTML and JavaScript with no build step. Progress is saved in the browser, backed up to Google Drive when you connect it, and can also be moved between devices with the progress code in Settings.

## What's in it

- **Home:** your streak, this week's plan, and a guided session: a 2 minute warm-up, today's exercise with a timer, then a scan of your drawing.
- **Streaks:** draw on any day to keep the streak going. You start with 1 streak freeze and earn another every 7 days in a row (you can hold up to 2). A freeze is used automatically when you miss a day.
- **Journey:** 36 weeks in 3 grades. Grade 1 covers lines, shapes and forms. Grade 2 covers perspective, light and shading. Grade 3 covers gesture, figures, people and places. Tuesdays and Fridays are architecture days: line weight, hatching, plans and sections, building perspective, entourage, axonometrics and urban sketching.
- **What should I draw?:** about 210 random prompts for objects, scenes and buildings, rated from 1 to 5 stars, each with a twist ("from below", "in 2-point perspective", "with cast shadows"). "For my week" picks a difficulty that matches your grade.
- **Tools:** a gesture timer with built-in mannequin poses or your own reference photos, warm-up drills, and a free practice timer.
- **Gallery:** your scans, with side by side comparison (Day 1 vs today).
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
- Google's sign-in lasts about an hour. After that, new scans wait on the device (shown with a cloud icon in the Gallery) until you tap **Connect** or **Upload pending scans** in Settings. Your progress also syncs whenever you're connected.
