# Firebase Configuration

## Project Details

- **Project Name**: MidisysAI
- **Project ID**: `midisysai`
- **Auth Domain**: `midisysai.firebaseapp.com`
- **Storage Bucket**: `midisysai.firebasestorage.app`

## Setup Instructions

### 1. Environment Configuration

Copy `.env.example` to `.env.local` and fill in your Firebase credentials:

```bash
cp .env.example .env.local
```

The Firebase configuration is loaded from environment variables (see `.env.example` for required variables).

### 2. Firebase CLI Setup

Per the project constitution, all Firebase operations MUST use the Firebase CLI:

```bash
# Install Firebase CLI globally
npm install -g firebase-tools

# Login to Firebase
firebase login

# Set the active project
firebase use midisysai

# Initialize Firebase in the project (if not already done)
firebase init
```

### 3. Local Development

Use Firebase emulators for local development:

```bash
# Start all emulators
firebase emulators:start

# Start specific emulators
firebase emulators:start --only auth,firestore
```

### 4. Deployment

```bash
# Deploy everything
firebase deploy

# Deploy specific services
firebase deploy --only hosting
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes

# Preview deployment changes
firebase deploy --dry-run
```

## Firebase Services Used

- **Authentication**: Email/password authentication for staff
- **Firestore**: NoSQL database for clinic data
- **Analytics**: Usage tracking (measurement ID configured)
- **Hosting**: Static web hosting for the React app

## Security Rules

Firestore security rules are managed via `firestore.rules` file and deployed using:

```bash
firebase deploy --only firestore:rules
```

## Important Notes

- Never commit `.env.local` to version control (it's gitignored via `*.local`)
- Always use environment variables for sensitive configuration
- Test with emulators before deploying to production
- Follow the Firebase CLI First principle from the project constitution
