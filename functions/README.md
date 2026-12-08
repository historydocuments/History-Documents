# Semantic answer grading

The public `gradeGameAnswer` HTTPS function asks Gemini to check unlisted answers for Krillion and Noillirk. The Gemini key is read from Firebase Secret Manager and is never included in the website bundle. Requests are limited to 30 per IP per minute and 120 per IP per day; only keyed HMACs of IP addresses are stored for rate limiting. The function looks up questions and tier examples from a generated server-side catalog instead of trusting client-supplied prompt data.

## Configure and deploy

The `historydocuments` project must be upgraded to the Blaze pay-as-you-go plan with a billing account linked. Firebase Secret Manager and Cloud Functions cannot be enabled on the Spark plan. Firebase/Google Cloud usage and Gemini API usage can be billed separately; consider setting a billing budget alert before enabling them.

From the repository root, store the Gemini API key as a Firebase secret and deploy the functions:

```sh
firebase functions:secrets:set GEMINI_API_KEY --project historydocuments
firebase deploy --only functions --project historydocuments
```

The CLI prompts for the secret value; do not put it in source control or the website build. Deploying all functions also updates the existing cleanup functions.
The deploy pre-hook regenerates `grading-catalog.json` from both games' source catalogs.

The website uses `https://us-central1-historydocuments.cloudfunctions.net/gradeGameAnswer`. If the Firebase project or region changes, update that endpoint in `games/krillion/shared/answer-grading.js` and the function's region in `functions/index.js`.
