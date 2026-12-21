import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { getApp, deleteApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  getAuth,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
} from "firebase/firestore/lite";
import { connect } from "../src/lib/firebase";
import { initial } from "../src/data/seed";

const projectId = "demo-sundar";
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8181");
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9199");
const test = await initializeTestEnvironment({
  projectId,
  firestore: {
    host: "127.0.0.1",
    port: 8181,
    rules: readFileSync("firestore.rules", "utf8"),
  },
});
const api = connect({ projectId, apiKey: "emulator-only", appId: "demo" });
const auth = getAuth(),
  db = getFirestore();
connectAuthEmulator(auth, "http://127.0.0.1:9199", { disableWarnings: true });
connectFirestoreEmulator(db, "127.0.0.1", 8181);
try {
  const guest = test.unauthenticatedContext().firestore();
  const stranger = test.authenticatedContext("guest-account").firestore();
  const password = crypto.randomUUID();
  const manager = (
    await createUserWithEmailAndPassword(auth, "client@example.test", password)
  ).user;
  const owner = (
    await createUserWithEmailAndPassword(auth, "owner@example.test", password)
  ).user;
  await test.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc("settings/access").set({ ownerUid: owner.uid });
  });
  assert.equal((await api.session())?.owner, true);
  await assertFails(guest.doc("editor/latest").get());
  await assertFails(stranger.doc("editor/latest").get());
  await assertFails(
    stranger.doc("settings/access").update({ clientUid: "guest-account" }),
  );
  await assertFails(guest.doc("website/live").set({ payload: "invalid" }));
  await assertSucceeds(guest.doc("website/live").get());
  console.log("Guest isolation and owner sign-in passed");
  const site = structuredClone(initial);
  site.plans[0].rate = 1901;
  const photo = await api.upload(
    new Blob([new Uint8Array(readFileSync("public/photos/hero-sm.webp"))], {
      type: "image/webp",
    }),
  );
  const ref = guest.doc("images/" + photo.slice(6));
  site.photos[0].url = photo;
  await api.save({ site, kind: "draft", rev: 0, summary: "Draft" });
  assert.equal((await api.getLive()).plans[0].rate, 1899);
  await assertFails(ref.get());
  site.plans[1].live = false;
  await api.save({ site, kind: "published", rev: 1, summary: "Publish" });
  assert.equal((await api.getLive()).plans[0].rate, 1901);
  assert.equal((await api.getLive()).plans.length, 6);
  await assertSucceeds(ref.get());
  await assertFails(guest.doc("revisions/2").get());
  await assert.rejects(
    api.save({ site, kind: "draft", rev: 1, summary: "Stale" }),
    /Another editor/,
  );
  assert.equal((await api.readVersion(1)).site.plans[1].live, true);
  console.log(
    "Firestore transactions, pricing, revisions, images and stale write rejection passed",
  );
  await api.setClient(manager.uid);
  await signInWithEmailAndPassword(auth, "client@example.test", password);
  assert.equal((await api.session())?.owner, false);
  await assertFails(api.setClient("not-authorised"));
  site.projects[0].live = false;
  await api.save({ site, kind: "published", rev: 2, summary: "Withdraw" });
  await assertFails(ref.get());
  await signInWithEmailAndPassword(auth, "owner@example.test", password);
  await api.setClient("");
  await signInWithEmailAndPassword(auth, "client@example.test", password);
  await assertFails(api.session());
  console.log("Client editing, unpublishing and revocation passed");
} finally {
  await test.cleanup();
  await deleteApp(getApp());
}
