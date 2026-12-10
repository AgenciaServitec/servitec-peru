import { getApps, getApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

export const getDailyReportsFirestore = () => {
  const app = getApps().some((app) => app.name === "[DEFAULT]")
    ? getApp()
    : initializeApp();

  return getFirestore(app);
};
