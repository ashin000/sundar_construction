import { initializeApp, type FirebaseOptions } from "firebase/app";
import {
  Bytes,
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  setDoc,
  updateDoc,
  serverTimestamp,
  type DocumentSnapshot,
} from "firebase/firestore/lite";
import {
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import {
  first,
  prepare,
  pack,
  mediaKeys,
  type State,
  type Save,
} from "./revisions";
import { publicSite, type Site } from "./model";
import { initial } from "../data/seed";

export function connect(config: FirebaseOptions) {
  const app = initializeApp(config);
  const db = getFirestore(app);
  const auth = getAuth(app);
  const current = doc(db, "editor/latest"),
    publicDoc = doc(db, "website/live"),
    access = doc(db, "settings/access");
  const fromSnap = (snap: DocumentSnapshot): State => {
    if (!snap.exists()) return first();
    const { rev, history = [], payload } = snap.data();
    return { rev, history, site: JSON.parse(payload) };
  };
  async function getLive(): Promise<Site> {
    const snap = await getDoc(publicDoc);
    return snap.exists()
      ? JSON.parse(snap.data().payload)
      : publicSite(initial);
  }
  async function login(email: string, password: string) {
    await setPersistence(auth, browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, password);
  }
  async function session() {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) return null;
    const meta = (await getDoc(access)).data();
    if (!meta || ![meta.ownerUid, meta.clientUid].includes(user.uid))
      throw Error("This account is not an authorised editor.");
    const owner = meta.ownerUid === user.uid;
    return {
      ...fromSnap(await getDoc(current)),
      name: user.email || "Editor",
      owner,
      manager: owner ? meta.clientUid || "" : "",
    };
  }
  async function save(input: Save) {
    const user = auth.currentUser;
    if (!user) throw Error("Please sign in to continue.");
    return runTransaction(db, async (tx) => {
      const last = fromSnap(await tx.get(current));
      const live = fromSnap(await tx.get(publicDoc));
      const state = prepare(input, last, live.site, user.email || "Editor");
      const body = {
        rev: state.rev,
        payload: pack(state.site),
        kind: input.kind,
        updatedAt: serverTimestamp(),
      };
      tx.set(current, { ...body, history: state.history });
      tx.set(doc(db, "revisions", String(state.rev)), body);
      if (input.kind === "published") {
        const site = publicSite(state.site);
        tx.set(publicDoc, {
          rev: state.rev,
          payload: pack(site),
          media: mediaKeys(site),
          updatedAt: serverTimestamp(),
        });
      }
      return state;
    });
  }
  async function readVersion(id: number) {
    if (!id) return first();
    const snap = await getDoc(doc(db, "revisions", String(id)));
    if (!snap.exists()) throw Error("This version was not found.");
    return fromSnap(snap);
  }
  async function upload(blob: Blob) {
    const id = crypto.randomUUID();
    await setDoc(doc(db, "images", id), {
      data: Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer())),
      createdAt: serverTimestamp(),
    });
    return "image:" + id;
  }
  async function photo(id: string) {
    const snap = await getDoc(doc(db, "images", id));
    if (!snap.exists()) throw Error("Photograph unavailable.");
    return URL.createObjectURL(
      new Blob([snap.data().data.toUint8Array()], { type: "image/webp" }),
    );
  }
  return {
    getLive,
    login,
    session,
    save,
    readVersion,
    upload,
    photo,
    logout: () => signOut(auth),
    reset: (email: string) => sendPasswordResetEmail(auth, email),
    setClient: async (uid: string) => {
      if (uid.length > 128 || /\s/.test(uid))
        throw Error("Enter a valid Firebase UID.");
      await updateDoc(access, { clientUid: uid });
      return uid;
    },
  };
}
