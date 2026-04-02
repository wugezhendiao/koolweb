# Kooldei - 3D Enamel Process Customization & E-commerce

An independent e-commerce platform featuring 3D rendering of the enamel process, built with React, Three.js, and Firebase.

## Features

- **3D Experience**: Interactive 3D visualization of enamel products with realistic depth and texture.
- **Crafting Process**: A step-by-step 3D animation showing the traditional Cloisonné enamel process.
- **Product Gallery**: A beautiful, responsive gallery of enamel coasters with parallax effects.
- **Admin Panel**: Manage products and home page sections (requires admin privileges).
- **Firebase Integration**: Real-time data syncing and Google Authentication.

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- A Firebase project

### Setup

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd kooldei
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Firebase**:
   - Create a new project in the [Firebase Console](https://console.firebase.google.com/).
   - Enable **Firestore Database** and **Authentication** (Google provider).
   - Copy your web app configuration and paste it into `firebase-applet-config.json`.
   - Update `firestore.rules` with your admin email if needed.

4. **Environment Variables**:
   - Create a `.env` file based on `.env.example`.
   - Add your `GEMINI_API_KEY` if you plan to use AI features.

5. **Run the development server**:
   ```bash
   npm run dev
   ```

6. **Build for production**:
   ```bash
   npm run build
   ```

## Configuration

### Firebase Config (`firebase-applet-config.json`)

Fill in your Firebase project details:

```json
{
  "projectId": "YOUR_PROJECT_ID",
  "appId": "YOUR_APP_ID",
  "apiKey": "YOUR_API_KEY",
  "authDomain": "YOUR_AUTH_DOMAIN",
  "firestoreDatabaseId": "YOUR_FIRESTORE_DATABASE_ID",
  "storageBucket": "YOUR_STORAGE_BUCKET",
  "messagingSenderId": "YOUR_MESSAGING_SENDER_ID"
}
```

### Admin Access

To grant yourself admin access, update the `isAdmin` function in `firestore.rules` and the `isFirstUser` check in `src/contexts/AuthContext.tsx` with your email address.

## License

This project is licensed under the MIT License.
