import React, { useCallback, useMemo, useState } from "react";
import {
  IconBrandWhatsapp,
  IconCalendar,
  IconHistory,
  IconMail,
  IconPhone,
  IconSearch,
  IconTrash,
  IconUser,
  IconUserOff,
  IconX,
} from "@tabler/icons-react";
import { Input } from "antd";
import dayjs from "dayjs";
import { motion } from "framer-motion";
import { orderBy } from "lodash";
import { useCollectionData } from "react-firebase-hooks/firestore";
import styled, { css, useTheme } from "styled-components";
import {
  Alert,
  Avatar,
  Button,
  Checkbox,
  Col,
  IconAction,
  Row,
  Space,
  Spin,
  Typography,
  useModalConfirm,
  useNotification,
} from "../../../components";
import { firestore } from "../../../firebase";
import { deleteContact } from "../../../firebase/collections";
import { useDefaultFirestoreProps } from "../../../hooks";
import { DrawerDetails } from "./ContactHistoryDrawer.tsx";

const { Title } = Typography;

export const ContactsIntegration = () => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [openDrawer, setOpenDrawer] = useState(false);
  const [selectedContact, setSelectedContact] = useState<any>(null);

  const { modalConfirm } = useModalConfirm();
  const { notification } = useNotification();
  const { assignDeleteProps } = useDefaultFirestoreProps();

  const contactsQuery = useMemo(
    () => firestore.collection("contacts").where("isDeleted", "==", false),
    []
  );

  const entriesQuery = useMemo(
    () => firestore.collection("entries").where("isDeleted", "==", false),
    []
  );

  const [contacts = [], contactsLoading, contactsError] =
    useCollectionData(contactsQuery);
  const [entries = [], entriesLoading] = useCollectionData(entriesQuery);

  const sortedAndFilteredContacts = useMemo(() => {
    const sorted = orderBy(contacts, ["createAt"], ["desc"]);
    const term = searchQuery.trim().toLowerCase();
    if (!term) return sorted;

    return sorted.filter((contact: any) => {
      const displayName =
        contact.fullName ||
        `${contact.firstName || ""} ${contact.paternalSurname || ""}`.trim();
      const phone =
        typeof contact.phone === "object"
          ? contact.phone?.number
          : contact.phone;
      const secondary = Array.isArray(contact.secondaryPhones)
        ? contact.secondaryPhones.join(" ")
        : "";

      const searchable = [displayName, contact.email, phone, secondary]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [contacts, searchQuery]);

  const entriesCountByContact = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      if (!entry.contactId) continue;
      counts.set(entry.contactId, (counts.get(entry.contactId) || 0) + 1);
    }
    return counts;
  }, [entries]);

  const contactEntries = useMemo(
    () =>
      entries.filter((entry: any) => entry.contactId === selectedContact?.id),
    [entries, selectedContact?.id]
  );

  const handleOpenDrawer = useCallback((contact: any) => {
    setSelectedContact(contact);
    setOpenDrawer(true);
  }, []);

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSelectedIds(sortedAndFilteredContacts.map((c: any) => c.id));
      } else {
        setSelectedIds([]);
      }
    },
    [sortedAndFilteredContacts]
  );

  const handleSelectItem = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  }, []);

  const onDeleteContact = useCallback(
    async (contact: any) => {
      try {
        await deleteContact(contact.id, assignDeleteProps(contact));
        setSelectedIds((prev) => prev.filter((id) => id !== contact.id));
        notification({
          type: "success",
          title: "¡Contacto eliminado exitosamente!",
        });
      } catch (e) {
        console.error(e);
        notification({
          type: "error",
          title: "Error al eliminar el contacto",
        });
      }
    },
    [assignDeleteProps, notification]
  );

  const onConfirmRemoveContact = useCallback(
    (contact: any) => {
      modalConfirm({
        content: "¿Estás seguro de que deseas eliminar este contacto?",
        onOk: async () => {
          await onDeleteContact(contact);
        },
      });
    },
    [modalConfirm, onDeleteContact]
  );

  const onConfirmRemoveBulk = useCallback(() => {
    modalConfirm({
      title: "¿Estás seguro de que quieres eliminar?",
      content: `Se eliminarán ${selectedIds.length} contactos seleccionados. Esta acción no se puede deshacer.`,
      onOk: async () => {
        try {
          const contactsToDelete = contacts.filter((c: any) =>
            selectedIds.includes(c.id)
          );

          await Promise.all(
            contactsToDelete.map((c: any) =>
              deleteContact(c.id, assignDeleteProps(c))
            )
          );

          notification({
            type: "success",
            title: `¡${selectedIds.length} contactos eliminados con éxito!`,
          });

          setSelectedIds([]);
        } catch (e) {
          console.error("Error en borrado masivo:", e);
          notification({
            type: "error",
            title: "Hubo un error al eliminar los contactos",
          });
        }
      },
    });
  }, [modalConfirm, selectedIds, contacts, assignDeleteProps, notification]);

  if (contactsError) {
    return (
      <CenterBox>
        <Col xs={24} md={12}>
          <Alert
            message="Error de Conexión"
            description="No se pudieron cargar los contactos desde Firebase. Inténtalo nuevamente."
            type="error"
            showIcon
          />
        </Col>
      </CenterBox>
    );
  }

  if (contactsLoading) {
    return (
      <CenterBox>
        <Spin size="large" />
        <LoadingText>Cargando contactos...</LoadingText>
      </CenterBox>
    );
  }

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <HeaderBar>
          <TitleGroup>
            <ResponsivePageTitle level={2}>
              Contactos ({sortedAndFilteredContacts.length})
            </ResponsivePageTitle>
            <SubtitleText>
              Directorio de clientes y remitentes registrados desde tus sitios
              web
            </SubtitleText>
          </TitleGroup>

          <SearchWrapper>
            <Input
              size="large"
              placeholder="Buscar por nombre, correo o celular..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSelectedIds([]);
              }}
              prefix={<IconSearch size={17} stroke={1.85} />}
              suffix={
                searchQuery ? (
                  <ClearIconBtn
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedIds([]);
                    }}
                    title="Limpiar búsqueda"
                  >
                    <IconX size={14} stroke={2} />
                  </ClearIconBtn>
                ) : null
              }
            />
          </SearchWrapper>
        </HeaderBar>
      </Col>

      <Col span={24}>
        <ContactsList
          contacts={sortedAndFilteredContacts}
          entriesCountByContact={entriesCountByContact}
          selectedIds={selectedIds}
          handleSelectAll={handleSelectAll}
          handleSelectItem={handleSelectItem}
          onConfirmRemoveContact={onConfirmRemoveContact}
          onConfirmRemoveBulk={onConfirmRemoveBulk}
          handleOpenDrawer={handleOpenDrawer}
        />
      </Col>

      <DrawerDetails
        open={openDrawer}
        setOpen={setOpenDrawer}
        selectedContact={selectedContact}
        entries={contactEntries}
        loading={entriesLoading}
      />
    </Row>
  );
};

interface ContactsListProps {
  contacts: any[];
  entriesCountByContact: Map<string, number>;
  selectedIds: string[];
  handleSelectAll: (checked: boolean) => void;
  handleSelectItem: (id: string) => void;
  onConfirmRemoveContact: (contact: any) => void;
  onConfirmRemoveBulk: () => void;
  handleOpenDrawer: (contact: any) => void;
}

const ContactsList: React.FC<ContactsListProps> = ({
  contacts,
  entriesCountByContact,
  selectedIds,
  handleSelectAll,
  handleSelectItem,
  onConfirmRemoveContact,
  onConfirmRemoveBulk,
  handleOpenDrawer,
}) => {
  const theme = useTheme();

  const isAllSelected =
    contacts.length > 0 && selectedIds.length === contacts.length;
  const isIndeterminate =
    selectedIds.length > 0 && selectedIds.length < contacts.length;

  if (contacts.length === 0) {
    return (
      <EmptyContainer>
        <IconUserOff size={36} stroke={1.5} />
        <p className="title">No hay contactos registrados</p>
        <span className="subtitle">
          Cuando lleguen nuevos formularios desde tus sitios aparecerán aquí.
        </span>
      </EmptyContainer>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <BulkActionBar>
        <SelectAllBox>
          <Checkbox
            indeterminate={isIndeterminate}
            onChange={(e) => handleSelectAll(e.target.checked)}
            checked={isAllSelected}
          />
          <span>
            {isAllSelected
              ? "Desmarcar todos"
              : `Seleccionar todos (${contacts.length})`}
          </span>
        </SelectAllBox>

        <Button
          danger
          type="primary"
          icon={<IconTrash size={16} stroke={1.85} />}
          disabled={selectedIds.length === 0}
          onClick={onConfirmRemoveBulk}
        >
          Eliminar contactos ({selectedIds.length})
        </Button>
      </BulkActionBar>

      <CardsStack>
        {contacts.map((contact) => {
          const displayName =
            contact.fullName?.trim() ||
            [
              contact.firstName,
              contact.paternalSurname,
              contact.maternalSurname,
            ]
              .filter(Boolean)
              .join(" ") ||
            "Cliente";

          const phoneNumber =
            typeof contact.phone === "object"
              ? contact.phone?.number || ""
              : contact.phone || "";
          const rawPrefix =
            typeof contact.phone === "object"
              ? contact.phone?.prefix || "+51"
              : "+51";
          const cleanPrefix = rawPrefix.replace("+", "");
          const hasPhone = Boolean(String(phoneNumber).trim());
          const interactionsCount = entriesCountByContact.get(contact.id) || 0;

          return (
            <ContactCard
              key={contact.id}
              $selected={selectedIds.includes(contact.id)}
            >
              <LeftCluster>
                <Checkbox
                  checked={selectedIds.includes(contact.id)}
                  onChange={() => handleSelectItem(contact.id)}
                />
                <Avatar
                  size={54}
                  src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                    displayName
                  )}&background=random`}
                />
              </LeftCluster>

              <MainContent onClick={() => handleOpenDrawer(contact)}>
                <TopMetaRow>
                  <ClientHeadline>
                    <ClientField>
                      <IconUser size={15} stroke={1.85} />
                      <span className="field-label">Nombres y apellidos:</span>
                      <strong>{displayName}</strong>
                    </ClientField>

                    <SolidBadge $bg="#2563EB" $fg="#FFFFFF">
                      Cliente
                    </SolidBadge>
                  </ClientHeadline>

                  <ContactLinks onClick={(e) => e.stopPropagation()}>
                    <ContactField>
                      <IconPhone size={15} stroke={1.85} />
                      <span className="field-label">Teléfono principal:</span>
                      {hasPhone ? (
                        <a href={`tel:+${cleanPrefix}${phoneNumber}`}>
                          +{cleanPrefix} {phoneNumber}
                        </a>
                      ) : (
                        <span className="empty-val">No registrado</span>
                      )}
                    </ContactField>

                    {contact.email && (
                      <ContactField>
                        <IconMail size={15} stroke={1.85} />
                        <span className="field-label">Email:</span>
                        <a href={`mailto:${contact.email}`}>{contact.email}</a>
                      </ContactField>
                    )}
                  </ContactLinks>
                </TopMetaRow>

                {contact.secondaryPhones &&
                  contact.secondaryPhones.length > 0 && (
                    <SecondaryPhonesBox>
                      <span className="sec-label">
                        Números secundarios vinculados:
                      </span>
                      <span>{contact.secondaryPhones.join(" · ")}</span>
                    </SecondaryPhonesBox>
                  )}

                <BottomMetaRow>
                  <MetaItems>
                    {contact.createAt?.toDate && (
                      <MetaBadge>
                        <IconCalendar size={13} stroke={1.85} />
                        <span>
                          Registrado el:{" "}
                          {dayjs(contact.createAt.toDate()).format(
                            "DD/MM/YYYY"
                          )}
                        </span>
                      </MetaBadge>
                    )}

                    <HistoryPillBtn
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDrawer(contact);
                      }}
                    >
                      <IconHistory size={13} stroke={2} />
                      <span>
                        {interactionsCount}{" "}
                        {interactionsCount === 1
                          ? "interacción"
                          : "interacciones"}
                      </span>
                    </HistoryPillBtn>
                  </MetaItems>

                  <ActionsCluster onClick={(e) => e.stopPropagation()}>
                    <Space size={4}>
                      {hasPhone && (
                        <IconAction
                          tooltipTitle="WhatsApp"
                          icon={<IconBrandWhatsapp size={18} stroke={1.85} />}
                          iconStyles={{ color: () => theme.colors.success }}
                          onClick={() =>
                            window.open(
                              `https://wa.me/${cleanPrefix}${phoneNumber}`,
                              "_blank",
                              "noopener,noreferrer"
                            )
                          }
                        />
                      )}

                      {contact.email && (
                        <IconAction
                          tooltipTitle="Enviar correo"
                          icon={<IconMail size={17} stroke={1.85} />}
                          iconStyles={{ color: () => theme.colors.warning }}
                          onClick={() =>
                            window.open(`mailto:${contact.email}`, "_self")
                          }
                        />
                      )}

                      {hasPhone && (
                        <IconAction
                          tooltipTitle="Llamar"
                          icon={<IconPhone size={17} stroke={1.85} />}
                          iconStyles={{ color: () => theme.colors.info }}
                          onClick={() =>
                            window.open(
                              `tel:+${cleanPrefix}${phoneNumber}`,
                              "_self"
                            )
                          }
                        />
                      )}

                      <IconAction
                        tooltipTitle="Ver historial"
                        icon={<IconHistory size={17} stroke={1.85} />}
                        iconStyles={{ color: () => theme.colors.primary }}
                        onClick={() => handleOpenDrawer(contact)}
                      />

                      <IconAction
                        tooltipTitle="Eliminar"
                        icon={<IconTrash size={17} stroke={1.85} />}
                        iconStyles={{ color: () => theme.colors.error }}
                        onClick={() => onConfirmRemoveContact(contact)}
                      />
                    </Space>
                  </ActionsCluster>
                </BottomMetaRow>
              </MainContent>
            </ContactCard>
          );
        })}
      </CardsStack>
    </motion.div>
  );
};

const CenterBox = styled.div`
  min-height: 360px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
`;

const LoadingText = styled.span`
  ${({ theme }) => css`
    color: ${theme.colors.fontSecondary};
    font-size: ${theme.font_sizes.sm};
    letter-spacing: normal;
  `}
`;

const HeaderBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
`;

const TitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const ResponsivePageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    letter-spacing: normal !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;

const SubtitleText = styled.span`
  ${({ theme }) => css`
    font-size: 13px;
    letter-spacing: normal;
    color: ${theme.colors.fontSecondary};
  `}
`;

const SearchWrapper = styled.div`
  width: 100%;
  max-width: 360px;

  @media (max-width: 640px) {
    max-width: 100%;
  }
`;

const ClearIconBtn = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    color: ${theme.colors.fontTertiary};
    padding: 2px;
    border-radius: ${theme.border_radius.xs};
    cursor: pointer;

    &:hover {
      color: ${theme.colors.fontPrimary};
      background: ${theme.colors.bgHover};
    }
  `}
`;

const EmptyContainer = styled.div`
  ${({ theme }) => css`
    border: 1px dashed ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    background: ${theme.colors.bgSecondary};
    padding: 56px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    letter-spacing: normal;
    color: ${theme.colors.fontTertiary};

    .title {
      margin: 4px 0 0;
      font-size: ${theme.font_sizes.md};
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
    }

    .subtitle {
      font-size: ${theme.font_sizes.sm};
      color: ${theme.colors.fontSecondary};
    }
  `}
`;

const BulkActionBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
`;

const SelectAllBox = styled.label`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 14px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    font-size: 13px;
    font-weight: ${theme.font_weight.medium};
    letter-spacing: normal;
    color: ${theme.colors.fontPrimary};
    cursor: pointer;
    user-select: none;
    transition: border-color ${theme.transitions.fast};

    &:hover {
      border-color: ${theme.colors.borderHover};
    }
  `}
`;

const CardsStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const ContactCard = styled.div<{ $selected: boolean }>`
  ${({ theme, $selected }) => css`
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px 18px;
    border-radius: ${theme.border_radius.lg};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${$selected ? theme.colors.primary : theme.colors.border};
    box-shadow: ${theme.shadows.sm};
    letter-spacing: normal;
    transition:
      border-color ${theme.transitions.fast},
      box-shadow ${theme.transitions.fast};

    &:hover {
      border-color: ${$selected
        ? theme.colors.primary
        : theme.colors.borderHover};
      box-shadow: ${theme.shadows.md};
    }

    @media (max-width: 768px) {
      flex-direction: column;
      align-items: flex-start;
      padding: 14px;
      gap: 10px;
    }
  `}
`;

const LeftCluster = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;

  .ant-avatar {
    flex-shrink: 0;
  }
`;

const MainContent = styled.div`
  flex: 1;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
`;

const TopMetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
`;

const ClientHeadline = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const ClientField = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
    font-size: 13.5px;
    letter-spacing: normal;

    svg {
      color: ${theme.colors.fontTertiary};
      flex-shrink: 0;
    }

    .field-label {
      color: ${theme.colors.fontSecondary};
    }

    strong {
      font-size: 14.5px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
    }
  `}
`;

const SolidBadge = styled.span<{ $bg: string; $fg: string }>`
  ${({ theme, $bg, $fg }) => css`
    display: inline-flex;
    align-items: center;
    padding: 2px 10px;
    border-radius: ${theme.border_radius.full};
    background: ${$bg};
    color: ${$fg};
    font-size: 11px;
    font-weight: 700;
    letter-spacing: normal;
    line-height: 1.4;
    white-space: nowrap;
  `}
`;

const ContactLinks = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  font-size: 13px;
  letter-spacing: normal;
`;

const ContactField = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-variant-numeric: tabular-nums;

    svg {
      color: ${theme.colors.fontTertiary};
      flex-shrink: 0;
    }

    .field-label {
      color: ${theme.colors.fontSecondary};
    }

    .empty-val {
      color: ${theme.colors.fontTertiary};
    }

    a {
      color: ${theme.colors.fontPrimary};
      font-weight: ${theme.font_weight.medium};
      transition: color ${theme.transitions.fast};

      &:hover {
        color: ${theme.colors.primary};
      }
    }
  `}
`;

const SecondaryPhonesBox = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    padding: 7px 12px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-size: 12.5px;
    letter-spacing: normal;
    color: ${theme.colors.fontPrimary};
    font-variant-numeric: tabular-nums;

    .sec-label {
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontSecondary};
    }
  `}
`;

const BottomMetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
`;

const MetaItems = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const MetaBadge = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    letter-spacing: normal;
    color: ${theme.colors.fontTertiary};
    font-variant-numeric: tabular-nums;
  `}
`;

const HistoryPillBtn = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 10px;
    border-radius: ${theme.border_radius.full};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-size: 12px;
    font-weight: ${theme.font_weight.medium};
    letter-spacing: normal;
    color: ${theme.colors.fontPrimary};
    cursor: pointer;
    font-variant-numeric: tabular-nums;
    transition: all ${theme.transitions.fast};

    svg {
      color: ${theme.colors.primary};
    }

    &:hover {
      border-color: ${theme.colors.primary};
      color: ${theme.colors.primary};
    }
  `}
`;

const ActionsCluster = styled.div`
  margin-left: auto;
`;
