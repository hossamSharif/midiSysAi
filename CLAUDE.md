# medisys-saas-clinic-management Development Guidelines

Auto-generated from all feature plans. **Last updated**: 2026-01-12

## Active Technologies

- TypeScript 5.8.2 + React 19.2.3 (001-firebase-integration)
- Firebase SDK v10+ + Vite 6.2.0 (001-firebase-integration)
- Firebase Firestore (001-firebase-integration)

## Project Structure

```text
# Current structure
├── App.tsx                    # Main app - Firebase provider context
├── index.tsx                  # Entry - Firebase initialization
├── types.ts                   # TypeScript interfaces
├── components/
│   ├── Dashboard.tsx
│   ├── QueueManager.tsx       # Real-time listener
│   ├── Invoices.tsx
│   ├── Doctors.tsx
│   ├── Services.tsx
│   ├── Expenses.tsx
│   ├── DailyAccounts.tsx
│   ├── UserManagement.tsx
│   ├── SettingsTab.tsx
│   └── LandingPage.tsx
├── services/
│   ├── gemini.ts              # AI integration
│   └── firebase/              # Firebase service layer
│       ├── config.ts
│       ├── auth.ts
│       ├── firestore.ts
│       └── hooks.ts
├── contexts/                  # React contexts
│   ├── AuthContext.tsx
│   └── ClinicContext.tsx
├── firestore.rules            # Security rules
└── tests/
    ├── unit/
    └── integration/
```

## Commands

```bash
# Development
npm run dev                    # Start Vite dev server
npx firebase emulators:start   # Start Firebase emulators

# Testing
npm test                       # Run Vitest tests
npm run lint                   # Run ESLint

# Firebase
npx firebase deploy --only firestore:rules    # Deploy security rules
npx firebase deploy --only firestore:indexes  # Deploy indexes
```

## Code Style

TypeScript + React: Follow standard conventions
- Use functional components with hooks
- Prefer named exports
- Use TypeScript strict mode
- Firebase modular SDK imports (tree-shakeable)

## Recent Changes

- 001-firebase-integration: Added TypeScript 5.8.2 + Firebase SDK v10+
- 001-firebase-integration: Added Firebase Firestore for multi-tenant data

<!-- MANUAL ADDITIONS START -->
## Feature Documentation

Current feature specs located in:
- `specs/001-firebase-integration/spec.md` - Feature specification
- `specs/001-firebase-integration/plan.md` - Implementation plan
- `specs/001-firebase-integration/research.md` - Technical research
- `specs/001-firebase-integration/data-model.md` - Firestore data model
- `specs/001-firebase-integration/quickstart.md` - Setup guide
- `specs/001-firebase-integration/contracts/` - Schema contracts

## Key Patterns

### Firebase Authentication
- Email/password authentication
- Custom claims for clinicId and role
- Session persistence with browserLocalPersistence

### Firestore Data Model
- Tenant-prefixed collections: `/clinics/{clinicId}/...`
- Security rules enforce tenant isolation
- Real-time listeners for queue collection only

### State Management
- React Context for auth and clinic data
- Custom hooks for Firestore operations
- Optimistic UI updates with rollback
<!-- MANUAL ADDITIONS END -->
