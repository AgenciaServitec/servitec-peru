import { firestore } from "../index";
import {
  fetchCollection,
  fetchDocument,
  setDocument,
  updateDocument,
  type WhereClauses,
} from "../firestore";

export interface CommissionVoucher {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  voucherType: "boleta" | "nota_venta";
  serialNumber: string;
  voucherImage: {
    uid: string;
    name: string;
    url: string;
    thumbUrl?: string;
  } | null;
  saleAmount?: number;
  notes?: string;
  status: "pending" | "approved" | "rejected";
  createAt?: any;
  updateAt?: any;
  isDeleted: boolean;
}

export const commissionsRef = firestore.collection("commissions");

export const getCommissionId = (): string => commissionsRef.doc().id;

export const fetchCommissions = async (
  whereClauses?: WhereClauses<CommissionVoucher>[]
): Promise<CommissionVoucher[]> =>
  fetchCollection<CommissionVoucher>(commissionsRef, whereClauses);

export const fetchCommission = async (
  commissionId: string
): Promise<CommissionVoucher | undefined> =>
  fetchDocument<CommissionVoucher>(commissionsRef.doc(commissionId));

export const addCommission = async (
  commission: Partial<CommissionVoucher>
): Promise<void> =>
  setDocument<Partial<CommissionVoucher>>(
    commissionsRef.doc(commission.id),
    commission
  );

export const updateCommission = async (
  commissionId: string,
  commission: Partial<CommissionVoucher>
): Promise<void> =>
  updateDocument<Partial<CommissionVoucher>>(
    commissionsRef.doc(commissionId),
    commission
  );

export const deleteCommission = async (
  commissionId: string,
  commission: Partial<CommissionVoucher>
): Promise<void> =>
  updateDocument<Partial<CommissionVoucher>>(
    commissionsRef.doc(commissionId),
    commission
  );
