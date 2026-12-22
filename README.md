# LearningHub

An e-learning platform where progress has to be earned: a lesson counts only after 80% of the video has actually been watched. Built as my Master's dissertation at Alexandru Ioan Cuza University of Iași.

**[Live demo](https://learninghub-frontend.vercel.app)** · **[Case study](https://alexandru-rotaru.vercel.app/case/learninghub.html)** · **[Back-end code](https://github.com/rotarualexandru22/learninghub-backend)**

> Student numbers, reviews, instructors and prices on the site are placeholder content.

## Features

- **Accounts:** registration, sign-in and password reset by email
- **Courses:** a catalogue, enrolment and a personal console
- **Video player:** custom controls, keyboard shortcuts and resume where you left off
- **Badges:** three levels that follow the student's progress
- **Admin panel:** add and remove courses, and grant badges

## How watch time works

1. The player adds a second only while the video is really playing.
2. Every 10 seconds, and on pause, it sends the new time to the API.
3. The API knows the lesson lengths and refuses more watch time than has passed since the lesson was started.
4. At 80% the lesson is complete. When every lesson is done, so is the course.

## Built with

| Part | Technology |
|---|---|
| Front end | React, Vite, Tailwind CSS, shadcn/ui, GSAP |
| API | Node.js, Express, MongoDB (Mongoose), JWT |
| Hosting | Vercel (front end), Render (API) |

## Run it locally

Start the [API](https://github.com/rotarualexandru22/learninghub-backend) on port 5000 first, then:

```bash
npm install
npm run dev
```

In development the app calls `http://localhost:5000`. The address is set in `apiUrl.js`.
