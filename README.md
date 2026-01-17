# Baraka-ToDo
Baraka – Task Manager Pro

Baraka is a modern, productivity-focused task management application designed to help users organize their daily focus with ease. It features a clean, responsive UI with both light and dark modes, and provides insightful dashboard analytics to track progress and efficiency.

🚀 Features

Intuitive Task Management: Quickly add tasks with specific dates, priority levels (Low, Medium, High), and custom categories.

Insightful Dashboard:

Efficiency Score: A visual representation of your task completion rate.

Focus Breakdown: See how your efforts are distributed across different categories.

Activity Log: A chronological history of your productivity.

Smart Filtering: Filter tasks by status (All, Pending, Completed) or by specific categories.

Category Management: Create, rename, or delete task categories to suit your workflow.

Dark Mode Support: Seamlessly toggle between light and dark themes based on your preference.

Local Persistence: Your tasks and settings are saved automatically using browser LocalStorage.

Browser Extension Ready: Includes a manifest.json for easy packaging as a Chrome or Edge extension.

🛠️ Tech Stack

Core: HTML5, CSS3, Vanilla JavaScript (ES6+)

Styling: Tailwind CSS for a utility-first, modern design.

Icons: Font Awesome 6

Fonts: Inter (via Google Fonts)

📦 Installation & Setup

Running Locally

Clone this repository or download the source files.

Open index.html directly in any modern web browser.

(Optional) If you want to modify styles, ensure you have Node.js installed to run Tailwind commands.

Installing as a Chrome Extension

Open Chrome and navigate to chrome://extensions/.

Enable Developer mode (top right toggle).

Click Load unpacked.

Select the project folder containing the manifest.json file.

📂 Project Structure

index.html: The main entry point and UI structure.

main.js: Contains all the application logic, state management, and DOM manipulation.

styles.css: Custom CSS for specific UI components and animations.

tailwind.css: The compiled Tailwind CSS utility file.

manifest.json: Configuration for browser extension usage.

data.json: A template for task structure.

📝 Usage Tips

Prioritize: Use the priority colors (Red for High, Amber for Medium, Gray for Low) to identify urgent tasks at a glance.

Dashboard Sync: Use the "Reset" icon on the dashboard to clear lifetime statistics and start fresh.

Categorize: Click on a category pill in the filter section to rename or delete that specific category.

📄 License

This project is licensed under the ISC License.

