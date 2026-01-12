<!--
Sync Impact Report
==================
Version change: N/A → 1.0.0 (initial constitution)
Modified principles: N/A (initial)
Added sections:
  - Core Principles (I. Firebase CLI First)
  - Technology Stack
  - Development Workflow
  - Governance
Removed sections: N/A
Templates requiring updates:
  - .specify/templates/plan-template.md ✅ (no changes needed - already generic)
  - .specify/templates/spec-template.md ✅ (no changes needed - already generic)
  - .specify/templates/tasks-template.md ✅ (no changes needed - already generic)
Follow-up TODOs: None
-->

# MediSys SaaS Clinic Management Constitution

## Core Principles

### I. Firebase CLI First

All database operations, deployments, and Firebase resource management MUST be performed
exclusively through the Firebase CLI. Direct console modifications are prohibited except
for initial project setup or emergency recovery.

**Non-Negotiable Rules:**
- Database schema changes MUST use `firebase deploy` with Firestore rules/indexes
- Authentication configuration MUST be managed via `firebase auth:export/import`
- Hosting deployments MUST use `firebase deploy --only hosting`
- Cloud Functions MUST be deployed via `firebase deploy --only functions`
- All CLI operations MUST target project `midisysai` (see `docs/fireBase.md` for config)

**Rationale:** CLI-first ensures reproducible deployments, version-controlled infrastructure,
and audit trails. Console changes are ephemeral and cannot be tracked in git.

## Technology Stack

**Runtime**: Node.js
**Backend Services**: Firebase (Firestore, Authentication, Hosting, Functions)
**Firebase Project**: `midisysai` (authDomain: midisysai.firebaseapp.com)
**Analytics**: Firebase Analytics (measurementId: G-RL5LX6Q5SV)
**Configuration**: Environment variables via `.env.local`

**Firebase CLI Commands Reference:**
- `firebase login` - Authenticate CLI
- `firebase use midisysai` - Set active project
- `firebase deploy` - Deploy all resources
- `firebase emulators:start` - Local development
- `firebase firestore:indexes` - Manage indexes

## Development Workflow

**Local Development:**
1. Use Firebase emulators for local testing (`firebase emulators:start`)
2. Never connect to production Firestore during development
3. Test authentication flows against emulator auth

**Deployment Process:**
1. All changes MUST be committed to git before deployment
2. Run `firebase deploy --only <resource>` for targeted deployments
3. Use `firebase deploy --dry-run` to preview changes
4. Production deployments require passing CI checks

**Code Review Requirements:**
- Firebase rules changes require explicit security review
- Cloud Functions changes require performance impact assessment
- Schema changes require migration plan documentation

## Governance

This constitution establishes the foundational principles for the MediSys SaaS project.
All development practices, code reviews, and architectural decisions MUST comply with
these principles.

**Amendment Procedure:**
1. Propose changes via pull request to `.specify/memory/constitution.md`
2. Document rationale and impact assessment
3. Require explicit approval from project maintainers
4. Update version following semantic versioning (MAJOR.MINOR.PATCH)

**Versioning Policy:**
- MAJOR: Removal or incompatible redefinition of principles
- MINOR: New principle added or existing principle materially expanded
- PATCH: Clarifications, wording improvements, non-semantic changes

**Compliance Review:**
- All PRs MUST verify alignment with constitution principles
- Firebase CLI usage MUST be validated in CI pipeline
- Runtime guidance available in project documentation

**Version**: 1.0.0 | **Ratified**: 2026-01-12 | **Last Amended**: 2026-01-12
