<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="tri-cities-chamber/public/tudo-logo-dark.png" />
  <img src="tri-cities-chamber/public/tudo-logo-light.png" alt="Tu-Do logo" width="160" />
</picture>

### A Tri-Cities Chamber of Commerce Project

**Turn sponsorship contracts into tasks.**

<br/>

[![Live demo](https://img.shields.io/badge/Live_Demo-Try_Tu--Do-FFC107?style=for-the-badge&labelColor=0B1120)](https://ADD-VERCEL-URL-HERE)

<br/>

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=flat-square&logo=shadcnui&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

</div>

<br/>

## What is Tu-Do?

Tu-Do is a web app that helps the Tri-Cities Chamber of Commerce manage its sponsorships.
Staff upload a signed contract, check what Tu-Do found, and every payment and promise shows up on a calendar and task list.
It works on phones, laptops and desktops, and is designed to be simple enough for anyone on the team to pick up on their first day.

<br/>

## The Challenge

Sponsorships are a key part of how the Chamber runs its events, and each contract comes with payment dates and promises to keep.
When we met with the Chamber, they told us that:

- **Entering a contract is slow**, because every detail has to be typed in by hand.
- **Payments and promises get lost** in e-blasts and spreadsheets.
- **Short-term interns struggle** to find what is due and where things are.
- **It is hard to see who changed what** on a contract.

When this information is spread across emails, spreadsheets and people's memories, it is easy for a payment to be missed or a promise to a sponsor to be forgotten.

<br/>

## What Tu-Do Achieves

### 📄 Faster contract entry
Upload a PDF or Word contract and Tu-Do pulls out the partner, event, amounts and payment dates, so staff don't have to type them.
You check what was found and fix anything that looks off before it is saved, so you stay in control of what goes in.

### 📅 Nothing slips through the cracks
Every payment and deliverable becomes a reminder on the calendar, with alerts before it is due.
Overdue items are flagged right away, so the team can follow up before a small delay turns into a bigger problem.

### 🤝 Everything in one place
Contracts, events, sponsors and tasks live together, instead of across emails and spreadsheets.
You can sort and filter by event, pillar or partner, so finding what you need takes seconds instead of a search through old messages.

### 🕒 A clear history
Each contract records who changed what, so anyone can see what is due and why.
This makes handovers easier and helps the team trust that the information in front of them is up to date.

<br/>

## How It Helps the Tri-Cities Chamber

| | |
| --- | --- |
| **For staff** | Less time on data entry, more time with partners and events. Upcoming payments and deadlines are on one calendar, so planning the week is quicker. |
| **For interns** | Short-term interns can see everything due this week on one page, without a long handover. The simple layout means they can start helping right away, even if they are not very tech-savvy. |
| **For sponsors** | Payments, tickets and promised deliverables are tracked, so partners get what they signed up for. Keeping promises on time helps build strong, lasting relationships with sponsors. |
| **For the Chamber** | Sponsorship work stays organized and easy to follow, even when the team changes from season to season. |

<br/>

## How We Built It

### 🗣️ Started with the client
We began with a meet and greet with the Chamber, where they rated each of their needs from 1 to 5.
Their top-rated needs (easy contract entry, simple navigation for interns, and a clear history of changes) shaped what we built first.

### 🎨 Designed for non-technical users
Every screen was designed around staff and interns who may not be very tech-savvy.
That meant short menus, plain language, a mobile-friendly layout, and a light and dark theme.
Our designers planned every screen in Figma before it was built.

### 🧪 Tested as we went
We wrote automated tests alongside the code, covering the logic for contracts, payments, reminders and dates.
Every change went through a pull request and was reviewed by a teammate before it was merged.

### 📈 By the numbers

<div align="center">

| 🗓️ **12 weeks** | 🔀 **55+ pull requests** | 💬 **160+ commits** | 🧪 **20+ tested modules** |
| :---: | :---: | :---: | :---: |

</div>

<br/>

## Project Status

Tu-Do is complete and was handed over to the Tri-Cities Chamber of Commerce in December 2026. It is now theirs to keep, use and build on.

<br/>

## The Team

<table>
  <tr>
    <th width="50%">💻 Developers</th>
    <th width="50%">🎨 Designers</th>
  </tr>
  <tr>
    <td valign="top">
      <b>Shervin Babaei</b><br/>
      <sub><i>Lead Developer and Technical Lead</i></sub><br/>
      The project's top contributor. Architected the app and its data layer, built the core calendar, events, reminders and sponsor features, and wrote most of the automated tests. Also led the team's development process, from planning and testing to code reviews.
      <br/><br/>
      <b>Tina Shabestari</b><br/>
      <sub><i>Developer</i></sub><br/>
      Built the first contract reader prototype and the payment and renewal reminders that keep contracts on track. Also created the sign-up, login and settings pages, the task details and review pop-ups, and comp tickets for partners.
      <br/><br/>
      <b>Ria Bhullar</b><br/>
      <sub><i>Database Developer</i></sub><br/>
      Explored how Tu-Do could move to a real database by building a prototype for sponsors and tickets with Supabase and Prisma. Also reviewed and merged teammates' pull requests.
    </td>
    <td valign="top">
      <b>John S.</b><br/>
      <sub><i>UI/UX Designer and Developer</i></sub><br/>
      Designed screens in Figma and helped bring them to life in code, including the landing page, the redesigned sidebar, the uploaded documents and archive views, and the events page. Also made updates requested by the client.
      <br/><br/>
      <b>Renzo Teves</b><br/>
      <sub><i>UI/UX Designer</i></sub><br/>
      Designed screens in Figma and turned the dashboard designs into reusable components, including the summary cards, upcoming due dates and PDF upload sections.
      <br/><br/>
      <b>Phillip Whan Tong</b><br/>
      <sub><i>UI/UX Designer</i></sub><br/>
      Designed screens in Figma and built the due dates component and search bar. Also cleaned up the dashboard styling so it follows one consistent naming style.
    </td>
  </tr>
</table>

<br/>

---

<div align="center">

Made by **BCIT IDSP 3380 · Group 6** · Fall 2026<br/>
for the **Tri-Cities Chamber of Commerce**

</div>
