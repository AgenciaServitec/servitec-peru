import React, { useEffect, useMemo, useRef, useState } from "react";
import { IconSearch } from "@tabler/icons-react";
import { Timestamp } from "firebase/firestore";
import { assign, isEmpty } from "lodash";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import {
  apiErrorNotification,
  getApiErrorResponse,
  useApiUserPatch,
} from "../../api";
import {
  CanAccess,
  Col,
  Input,
  Row,
  Title,
  useModalConfirm,
  useNotification,
} from "../../components";
import { assistancesRef } from "../../firebase/collections";
import { useAuthentication, useGlobalData } from "../../providers";
import { UserAssistancesTable } from "./UserAssistancesTable.tsx";
import { UsersTable } from "./UsersTable.tsx";

export interface Phone {
  prefix: string;
  number: string;
}

export interface ProfilePhoto {
  uid: string;
  name: string;
  url: string;
  thumbUrl?: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  paternalSurname: string;
  maternalSurname: string;
  dni: string;
  cip?: string;
  phone?: Phone;
  profilePhoto?: ProfilePhoto | null;
  secondaryEmail?: string;
  bloodGroup?: string;
  workPlace?: string;
  cgi?: boolean;
  roleCode?: string;
  searchData?: string[];
  createAt: Timestamp;
  updateAt?: Timestamp;
  isDeleted: boolean;
  updateBy?: string;
  payPerMinute?: number;
  foodVoucher?: number;
  accountNumber?: string;
  currentAccountCode?: string;
}

export const Users: React.FC = () => {
  const navigate = useNavigate();
  const { authUser } = useAuthentication();
  const { users } = useGlobalData();
  const { patchUser, patchUserResponse } = useApiUserPatch();
  const { modalConfirm } = useModalConfirm();
  const { notification } = useNotification();

  const assistancesSectionRef = useRef<HTMLDivElement | null>(null);

  const [userSearch, setUserSearch] = useState<string>("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const userAssistancesQuery = useMemo(
    () =>
      selectedUser
        ? assistancesRef
            .where("userId", "==", selectedUser.id)
            .where("isDeleted", "==", false)
        : null,
    [selectedUser]
  );

  const [userAssistances, loadingAssistances] =
    useCollectionData(userAssistancesQuery);

  const onEditUser = (user: User): void => navigate(user.id);

  const removeUser = async (user: User): Promise<void> => {
    const response = await patchUser(user);

    if (!patchUserResponse.ok) {
      throw new Error(response);
    }

    notification({
      type: "success",
      title: "¡Usuario eliminado exitosamente!",
    });
  };

  const onDeleteUser = async (user: User): Promise<void> => {
    try {
      const userToDelete = assign({}, user, {
        updateBy: authUser?.email,
        isDeleted: true,
      });

      await removeUser(userToDelete);
    } catch (e) {
      const errorResponse = await getApiErrorResponse(e);
      apiErrorNotification(errorResponse);
    }
  };

  const onConfirmRemoveUser = (user: User): void => {
    modalConfirm({
      content: "El usuario se eliminará",
      onOk: async () => {
        await onDeleteUser(user);
      },
    });
  };

  const handleUserSearch = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setUserSearch(e.target.value);
  };

  const usersView = useMemo(() => {
    if (isEmpty(userSearch.trim())) return users;
    const term = userSearch.toLowerCase().trim();
    return users.filter((user) => {
      const searchText =
        `${user.firstName} ${user.paternalSurname} ${user.maternalSurname} ${user.dni}`.toLowerCase();
      return searchText.includes(term);
    });
  }, [userSearch, users]);

  const scrollToAssistances = () => {
    requestAnimationFrame(() => {
      assistancesSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  useEffect(() => {
    if (selectedUser) {
      scrollToAssistances();
    }
  }, [selectedUser]);

  const onViewAssistances = (user: User): void => {
    if (selectedUser?.id === user.id) {
      scrollToAssistances();
      return;
    }
    setSelectedUser(user);
  };

  return (
    <Row gutter={[16, 20]}>
      <Col span={24}>
        <ResponsivePageTitle level={2}>
          Usuarios ({usersView.length})
        </ResponsivePageTitle>
      </Col>
      <Col span={24}>
        <Input
          label="Búsqueda de usuarios"
          value={userSearch}
          onChange={handleUserSearch}
          name="userSearch"
          suffix={<IconSearch size={18} stroke={1.75} />}
        />
      </Col>
      <Col span={24}>
        <CanAccess permission="users_view_list">
          <UsersTable
            users={usersView}
            onEditUser={onEditUser}
            onRemoveUser={onConfirmRemoveUser}
            onViewAssistances={onViewAssistances}
          />
        </CanAccess>
      </Col>
      {selectedUser && (
        <Col span={24} ref={assistancesSectionRef}>
          <UserAssistancesTable
            selectedUser={selectedUser}
            loadingAssistances={loadingAssistances}
            userAssistances={userAssistances ?? []}
            onClose={() => setSelectedUser(null)}
          />
        </Col>
      )}
    </Row>
  );
};

const ResponsivePageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;
