/ralph-loop
## Feature Configuration

- **Feature:** `001-firebase-integration`
- **Branch:** `git checkout 001-firebase-integration`

---PHASE 3 — COMPLETION CHECK

Read specs/001-firebase-integration/tasks.md
If any tasks unchecked (- [ ]), complete them first
Mark completed tasks (- [x])



## PHASE 4 — ROTATING PERSONA REVIEW

*Cycle each iteration*

### ITERATION MOD 6:

**[0] CODE REVIEWER:**
- Review code for bugs, security issues, edge cases
- Check error handling and types
- Fix any issues found

**[1] SYSTEM ARCHITECT:**
- Review file structure and dependencies
- Check separation of concerns
- Refactor if needed

**[2] FRONTEND DESIGNER:**
- Use /frontend-design skill
- Review UI/UX for this feature
- Improve components, accessibility, responsiveness

**[3] QA ENGINEER:**
- Run npm test
- Check test coverage, aim for 90%+
- Write missing unit tests for edge cases
- Run npm run lint && npm run build

**[4] PROJECT MANAGER:**
- Verify all acceptance criteria met
- Check specs/001-firebase-integration/spec.md requirements
- Document any gaps

**[5] BUSINESS ANALYST:**
- Review feature from user perspective
- Check if flows make sense
- Identify UX friction points

---

## EACH ITERATION:

1. Identify current persona (iteration % 6)
2. Perform that persona's review
3. Make ONE improvement or fix
4. Commit with message: `[persona] description`
5. If no issues found by ANY persona for 2 full cycles, output completion

---

## OUTPUT

```xml
<promise>FEATURE_READY</promise>
```

*Output when all personas report no issues.*

```bash
" --completion-promise "FEATURE_READY" --max-iterations 25
```