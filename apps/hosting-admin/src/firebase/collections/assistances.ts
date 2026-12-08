import { firestore } from "../index";
import { Timestamp } from "firebase/firestore";
import { fetchCollection, fetchDocument } from "../firestore";
import moment from "moment-timezone";
import type { Assistance } from "../../globalTypes.ts";

export const assistancesRef = firestore.collection("assistances");

export const getAssistanceId = (): string => assistancesRef.doc().id;

export const fetchAssistance = async (
  id: string
): Promise<Assistance | undefined> =>
  fetchDocument<Assistance>(assistancesRef.doc(id));

export const fetchAssistances = async (): Promise<Assistance[] | undefined> =>
  fetchCollection<Assistance>(assistancesRef.where("isDeleted", "==", false));

export const fetchTodayAssistancesByUserId = async (
  userId: string
): Promise<Assistance[] | undefined> => {
  const todayStart = moment().tz("America/Lima").startOf("day").toDate();
  const todayEnd = moment().tz("America/Lima").endOf("day").toDate();

  return fetchCollection<Assistance>(
    assistancesRef
      .where("userId", "==", userId)
      .where("entry.dateTimestamp", ">=", Timestamp.fromDate(todayStart))
      .where("entry.dateTimestamp", "<=", Timestamp.fromDate(todayEnd))
      .where("isDeleted", "==", false)
      .limit(1)
  );
};

export const fetchTodayAllAssistances = async (): Promise<
  Assistance[] | undefined
> => {
  const todayStart = moment().tz("America/Lima").startOf("day").toDate();
  const todayEnd = moment().tz("America/Lima").endOf("day").toDate();

  return fetchCollection<Assistance>(
    assistancesRef
      .where("entry.dateTimestamp", ">=", Timestamp.fromDate(todayStart))
      .where("entry.dateTimestamp", "<=", Timestamp.fromDate(todayEnd))
      .where("isDeleted", "==", false)
  );
};

export const addAssistance = async (assistance: Assistance) =>
  assistancesRef.doc(assistance.id).set(assistance);

export const updateAssistance = async (
  assistanceId: string,
  assistance: Partial<Assistance>
) => assistancesRef.doc(assistanceId).update(assistance);

export const fetchAssistancesByDate = async (
  date: string
): Promise<Assistance[]> => {
  const selectedDate = moment.tz(date, "YYYY-MM-DD", true, "America/Lima");

  if (!selectedDate.isValid()) {
    throw new Error("La fecha seleccionada no es válida.");
  }

  const start = selectedDate.clone().startOf("day").toDate();
  const end = selectedDate.clone().add(1, "day").startOf("day").toDate();

  const assistances = await fetchCollection<Assistance>(
    assistancesRef
      .where("entry.dateTimestamp", ">=", Timestamp.fromDate(start))
      .where("entry.dateTimestamp", "<", Timestamp.fromDate(end))
      .where("isDeleted", "==", false)
  );

  if (!assistances) {
    throw new Error("No se pudieron consultar las asistencias.");
  }

  return assistances;
};
