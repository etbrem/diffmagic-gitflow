// Public, non-secret configuration for the POC sign-in flow.
export const CLIENT_ID = "Iv23liffgOVpWvJfex2o";
export const REDIRECT_URI = "https://etbrem.github.io/diffmagic-gitflow/auth/callback";
export const EXCHANGE_URL = "https://diffmagic-exchange-poc.etbrem3.workers.dev/exchange";
export const AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
export const REPO = "etbrem/diffmagic-gitflow";
// Fixed, harmless fixtures used by the callback checks.
export const FIXTURE_ARTIFACT_ID = 16226981850;       // proof-harmless, run 48182138723
export const FIXTURE_ENTRY = "hello.txt";
export const FIXTURE_ENTRY_SHA256 = "ca13213d811e387f8d72c9d34ef2f97ae21bd26cf6c3bdae9f550717c9115e42";
export const CONTENTS_PATH = "pom.xml";
export const CONTENTS_REF = "421cb0a92d12fd481439f0b59517c603c535e2d5";
export const CONTENTS_SHA256 = "62315cba5689f86a5af12fe2b1d4db6c7445dffc6e92ff32c9a4daa1b1bc9798";
