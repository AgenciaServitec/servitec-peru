import { type ReactNode, useMemo } from "react";
import styled, { createGlobalStyle } from "styled-components";
import { Avatar, Button, Dropdown, Layout, Menu, type MenuProps } from "antd";
import {
  IconAddressBook,
  IconAdjustments,
  IconBell,
  IconBuilding,
  IconBuildingStore,
  IconClipboardList,
  IconDotsVertical,
  IconFileText,
  IconHome,
  IconInbox,
  IconList,
  IconLogout,
  IconNotification,
  IconPackage,
  IconPackages,
  IconQrcode,
  IconReceipt2,
  IconSearch,
  IconServerCog,
  IconSettings,
  IconShieldCheck,
  IconSquarePlus,
  IconTool,
  IconTruck,
  IconUserCheck,
  IconUserCircle,
  IconUsers,
} from "@tabler/icons-react";
import { usePermissions } from "../../providers/PermissionsProvider.tsx";
import { useAuthentication } from "../../providers";

const { Sider } = Layout;

type AntMenuItem = NonNullable<MenuProps["items"]>[number];

interface MenuItemCustom {
  key: string;
  label: string;
  icon?: ReactNode;
  type?: "group";
  permission?: string;
  onClick?: () => void;
  children?: MenuItemCustom[];
}

type SidebarLayoutProps = {
  collapsed: boolean;
  onNavigateTo: (url: string) => void;
};

export const SidebarLayout = ({
  collapsed,
  onNavigateTo,
}: SidebarLayoutProps) => {
  const { authUser } = useAuthentication();
  const { permissions, hasPermission, loading } = usePermissions();

  const onClickMenu = (pathname: string) => {
    onNavigateTo(pathname);
  };

  const onClickHome = () => {
    onNavigateTo("/home");
  };

  const fullName =
    `${authUser?.firstName || ""} ${authUser?.paternalSurname || ""} ${authUser?.maternalSurname || ""}`.trim() ||
    "Usuario";
  const userEmail = authUser?.email || "";
  const avatarSrc = "https://api.dicebear.com/7.x/avataaars/svg?seed=Servitec";

  const items: MenuItemCustom[] = [
    {
      label: "Inicio",
      key: "home",
      icon: <IconHome size={16} stroke={1.75} />,
      onClick: () => onClickHome(),
    },
    {
      type: "group",
      key: "group-administration",
      label: "ADMINISTRACIÓN",
      children: [
        {
          label: "Usuarios",
          key: "users",
          icon: <IconUsers size={16} stroke={1.75} />,
          onClick: () => onClickMenu("/users"),
          permission: "users_view_list",
        },
        {
          label: "Roles y Permisos",
          key: "rolesAndPermissions",
          icon: <IconShieldCheck size={16} stroke={1.75} />,
          permission: "roles_view",
          children: [
            {
              label: "Crear Rol",
              key: "role-new",
              icon: <IconSquarePlus size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/roles-and-permissions/new"),
              permission: "roles_create",
            },
            {
              label: "Lista de Roles",
              key: "roles-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/roles-and-permissions"),
              permission: "roles_view",
            },
          ],
        },
        {
          label: "Configuración",
          key: "settings-group",
          icon: <IconSettings size={16} stroke={1.75} />,
          permission: "",
          children: [
            {
              label: "General",
              key: "settings-general",
              icon: <IconAdjustments size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/settings/general"),
              permission: "",
            },
            {
              label: "Sistema",
              key: "settings-system",
              icon: <IconServerCog size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/settings/system"),
              permission: "",
            },
          ],
        },
      ],
    },
    {
      type: "group",
      key: "group-commercial",
      label: "GESTIÓN COMERCIAL",
      children: [
        {
          label: "Cotizaciones",
          key: "quotations-group",
          icon: <IconFileText size={16} stroke={1.75} />,
          permission: "quotes_view_all",
          children: [
            {
              label: "Crear Cotización",
              key: "quotation-new",
              icon: <IconSquarePlus size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/quotations/new"),
              permission: "quotes_create",
            },
            {
              label: "Lista de cotizaciones",
              key: "quotations-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/quotations"),
              permission: "quotes_view_all",
            },
          ],
        },
        {
          label: "Comisiones",
          key: "commissions-group",
          icon: <IconReceipt2 size={16} stroke={1.75} />,
          permission: "quotes_view_all",
          children: [
            {
              label: "Crear Comisión",
              key: "commissions-new",
              icon: <IconSquarePlus size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/commissions/new"),
              permission: "quotes_create",
            },
            {
              label: "Lista de Comisiones",
              key: "commissions-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/commissions"),
              permission: "quotes_view_all",
            },
          ],
        },
        {
          label: "Solicitudes de Servicio",
          key: "services-requests-group",
          icon: <IconTool size={16} stroke={1.75} />,
          permission: "service_view_all",
          children: [
            {
              label: "Lista de Solicitudes",
              key: "services-requests-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/services-requests"),
              permission: "service_view_all",
            },
          ],
        },
      ],
    },
    {
      type: "group",
      key: "group-websites",
      label: "SITIOS WEB",
      children: [
        {
          label: "Contactos",
          key: "web-manager-contacts",
          icon: <IconAddressBook size={16} stroke={1.75} />,
          onClick: () => onClickMenu("/web-manager/contacts"),
          permission: "entry_view_all",
        },
        {
          label: "Clientes",
          key: "web-manager-sites",
          icon: <IconBuilding size={16} stroke={1.75} />,
          permission: "client_view_all",
          children: [
            {
              label: "Crear Cliente",
              key: "client-new",
              icon: <IconSquarePlus size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/web-manager/sites/new"),
              permission: "client_create",
            },
            {
              label: "Lista de Clientes",
              key: "clients-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/web-manager/sites"),
              permission: "client_view_all",
            },
          ],
        },
        {
          label: "Entradas",
          key: "web-manager-entries",
          icon: <IconInbox size={16} stroke={1.75} />,
          onClick: () => onClickMenu("/web-manager/entries"),
          permission: "entry_view_all",
        },
        {
          label: "Revisión de Webs",
          key: "web-manager-reviews",
          icon: <IconSearch size={16} stroke={1.75} />,
          onClick: () => onClickMenu("/web-manager/reviews"),
          permission: "website_review_view_all",
        },
      ],
    },
    {
      type: "group",
      key: "group-operations",
      label: "OPERACIONES",
      children: [
        {
          label: "Inventario",
          key: "inventory-group",
          icon: <IconPackages size={16} stroke={1.75} />,
          permission: "",
          children: [
            {
              label: "Productos",
              key: "inventory-products-group",
              icon: <IconPackage size={15} stroke={1.75} />,
              children: [
                {
                  label: "Agregar Producto",
                  key: "inventory-product-new",
                  icon: <IconSquarePlus size={14} stroke={1.75} />,
                  onClick: () => onClickMenu("/inventory/products/new"),
                  permission: "",
                },
                {
                  label: "Lista de Productos",
                  key: "inventory-products-list",
                  icon: <IconList size={14} stroke={1.75} />,
                  onClick: () => onClickMenu("/inventory/products"),
                  permission: "",
                },
              ],
            },
            {
              label: "Sedes / Sucursales",
              key: "inventory-branches-group",
              icon: <IconBuildingStore size={15} stroke={1.75} />,
              children: [
                {
                  label: "Agregar Sede",
                  key: "inventory-branch-new",
                  icon: <IconSquarePlus size={14} stroke={1.75} />,
                  onClick: () => onClickMenu("/inventory/branches/new"),
                  permission: "",
                },
                {
                  label: "Lista de Sedes",
                  key: "inventory-branches-list",
                  icon: <IconList size={14} stroke={1.75} />,
                  onClick: () => onClickMenu("/inventory/branches"),
                  permission: "",
                },
              ],
            },
          ],
        },
        {
          label: "Proveedores",
          key: "suppliers",
          icon: <IconTruck size={16} stroke={1.75} />,
          permission: "suppliers_view_all",
          children: [
            {
              label: "Crear Proveedor",
              key: "supplier-new",
              icon: <IconSquarePlus size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/suppliers/new"),
              permission: "suppliers_create",
            },
            {
              label: "Lista de Proveedores",
              key: "suppliers-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/suppliers"),
              permission: "suppliers_view_all",
            },
          ],
        },
        {
          label: "Asistencias",
          key: "assistances-group",
          icon: <IconUserCheck size={16} stroke={1.75} />,
          permission: "assist_view_all",
          children: [
            {
              label: "Marcar asistencia",
              key: "assistance-new",
              icon: <IconSquarePlus size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/assistances/assistance"),
              permission: "assist_mark_self",
            },
            {
              label: "Lista de asistencias",
              key: "assistances-list",
              icon: <IconClipboardList size={14} stroke={1.75} />,
              onClick: () => onClickMenu("/assistances"),
              permission: "assist_view_all",
            },
          ],
        },
        {
          label: "Herramientas",
          key: "tools-group",
          icon: <IconTool size={16} stroke={1.75} />,
          permission: "",
          children: [
            {
              label: "Códigos QR",
              key: "tool-qr",
              icon: <IconQrcode size={15} stroke={1.75} />,
              children: [
                {
                  label: "Crear Código QR",
                  key: "tool-qr-new",
                  icon: <IconSquarePlus size={14} stroke={1.75} />,
                  onClick: () => onClickMenu("/tools/qr-generator/new"),
                  permission: "",
                },
                {
                  label: "Lista de Códigos QR",
                  key: "tool-qr-list",
                  icon: <IconList size={14} stroke={1.75} />,
                  onClick: () => onClickMenu("/tools/qr-generator"),
                  permission: "",
                },
              ],
            },
          ],
        },
      ],
    },
  ];

  const userDropdownItems: MenuProps["items"] = [
    {
      key: "user-info",
      disabled: true,
      className: "user-dropdown-header",
      label: (
        <DropdownHeaderContainer>
          <Avatar shape="square" size={32} src={avatarSrc} />
          <UserInfo>
            <span className="name">{fullName}</span>
            <span className="email">{userEmail}</span>
          </UserInfo>
        </DropdownHeaderContainer>
      ),
    },
    { type: "divider" },
    {
      key: "profile",
      icon: <IconUserCircle size={16} stroke={1.75} />,
      label: "Perfil",
      onClick: () => onClickMenu("/profile"),
    },
    {
      key: "notifications",
      icon: <IconNotification size={16} stroke={1.75} />,
      label: "Notificaciones",
      onClick: () => onClickMenu("/notifications"),
    },
    { type: "divider" },
    {
      key: "logout",
      danger: true,
      icon: <IconLogout size={16} stroke={1.75} />,
      label: "Cerrar sesión",
    },
  ];

  const filterItems = (menuItems: MenuItemCustom[]): AntMenuItem[] => {
    const result: AntMenuItem[] = [];

    for (const item of menuItems) {
      if (
        item.permission &&
        item.permission !== "" &&
        !hasPermission(item.permission)
      ) {
        continue;
      }

      const { permission: _permission, children, type, ...rest } = item;

      if (children) {
        const authorizedChildren = filterItems(children);
        if (authorizedChildren.length === 0) continue;
        result.push({
          ...rest,
          ...(type ? { type } : {}),
          children: authorizedChildren,
        });
      } else {
        result.push(rest);
      }
    }

    return result;
  };

  const authorizedItems = useMemo(() => filterItems(items), [permissions]);

  if (loading) return null;

  return (
    <StyledSider
      width={260}
      collapsed={collapsed}
      collapsedWidth={0}
      trigger={null}
    >
      <UserDropdownGlobalStyles />
      <SidebarContent $collapsed={collapsed}>
        <TopbarHeader>
          <LogoContainer>
            <LogoImg src="/logo-servitec.png" alt="Servitec Perú Logo" />
            <VersionBadge>v0.0.2</VersionBadge>
          </LogoContainer>

          <IconButton
            icon={<IconBell size={16} stroke={1.75} />}
            onClick={() => onClickMenu("/notifications")}
            title="Notificaciones"
          />
        </TopbarHeader>

        <MenuContainer>
          <Menu
            defaultSelectedKeys={["home"]}
            mode="inline"
            items={authorizedItems}
            inlineIndent={12}
          />
        </MenuContainer>

        <Dropdown
          menu={{ items: userDropdownItems }}
          trigger={["click"]}
          align={{ points: ["bl", "br"], offset: [8, 0] }}
          overlayClassName="servitec-user-dropdown"
        >
          <UserProfileTrigger role="button" tabIndex={0}>
            <Avatar shape="square" size={32} src={avatarSrc} />
            <UserInfo>
              <span className="name">{fullName}</span>
              <span className="email">{userEmail}</span>
            </UserInfo>
            <IconDotsVertical size={16} stroke={1.75} className="dots-icon" />
          </UserProfileTrigger>
        </Dropdown>
      </SidebarContent>
    </StyledSider>
  );
};

const UserDropdownGlobalStyles = createGlobalStyle`
  .servitec-user-dropdown {
    min-width: 224px;
    letter-spacing: normal;

    .ant-dropdown-menu {
      padding: 4px;
      border-radius: ${({ theme }) => theme.border_radius.md};
      border: 1px solid ${({ theme }) => theme.colors.border};
      letter-spacing: normal;
    }

    .ant-dropdown-menu-item {
      border-radius: ${({ theme }) => theme.border_radius.sm};
      padding: 7px 10px;
      gap: 8px;
      font-size: ${({ theme }) => theme.font_sizes.sm};
      letter-spacing: normal;

      .ant-dropdown-menu-item-icon {
        margin-inline-end: 0;
        color: ${({ theme }) => theme.colors.fontSecondary};
      }

      &.ant-dropdown-menu-item-danger .ant-dropdown-menu-item-icon {
        color: inherit;
      }
    }

    .ant-dropdown-menu-item-disabled.user-dropdown-header {
      cursor: not-allowed !important;
      opacity: 1;
      padding: 6px 8px;
      background: transparent !important;

      * {
        cursor: not-allowed !important;
      }

      &:hover {
        background: transparent !important;
      }
    }

    .ant-dropdown-menu-item-divider {
      margin-block: 4px;
      background-color: ${({ theme }) => theme.colors.divider};
    }
  }
`;

const StyledSider = styled(Sider)`
  background: transparent;
  height: 100vh;
  position: sticky;
  top: 0;
  overflow: hidden;
  letter-spacing: normal;
  transition: all ${({ theme }) => theme.transitions.normal};

  .ant-layout-sider-children {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 0;
    overflow: hidden;
  }
`;

const SidebarContent = styled.div<{ $collapsed: boolean }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: ${({ theme }) => theme.spacing.sm};
  letter-spacing: normal;
  opacity: ${({ $collapsed }) => ($collapsed ? 0 : 1)};
  visibility: ${({ $collapsed }) => ($collapsed ? "hidden" : "visible")};
  transition:
    opacity ${({ theme }) => theme.transitions.fast},
    visibility ${({ theme }) => theme.transitions.fast};
`;

const TopbarHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${({ theme }) => theme.spacing.sm};
  border-bottom: 1px solid ${({ theme }) => theme.colors.divider};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

const LogoContainer = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
`;

const LogoImg = styled.img`
  height: 26px;
  object-fit: contain;
`;

const VersionBadge = styled.span`
  background: ${({ theme }) => theme.colors.bgTertiary};
  color: ${({ theme }) => theme.colors.fontSecondary};
  padding: 2px 6px;
  border-radius: ${({ theme }) => theme.border_radius.xs};
  font-size: 10px;
  font-weight: ${({ theme }) => theme.font_weight.medium};
  letter-spacing: normal;
  border: 1px solid ${({ theme }) => theme.colors.border};
`;

const IconButton = styled(Button)`
  background: transparent;
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.fontSecondary};
  border-radius: ${({ theme }) => theme.border_radius.sm};
  height: 34px;
  width: 34px;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: ${({ theme }) => theme.colors.bgHover};
    color: ${({ theme }) => theme.colors.fontPrimary};
    border-color: ${({ theme }) => theme.colors.borderHover};
  }
`;

const MenuContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  margin-inline: -${({ theme }) => theme.spacing.xs};

  .ant-menu {
    background: transparent;
    border-inline-end: none;
    letter-spacing: normal;

    .ant-menu-item-group-title {
      color: ${({ theme }) => theme.colors.fontTertiary};
      font-size: 11px;
      font-weight: ${({ theme }) => theme.font_weight.semibold};
      letter-spacing: normal;
      padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
      margin-top: ${({ theme }) => theme.spacing.xs};
    }

    .ant-menu-item,
    .ant-menu-submenu-title {
      color: ${({ theme }) => theme.colors.fontSecondary};
      height: 36px;
      line-height: 36px;
      margin-block: 2px;
      border-radius: ${({ theme }) => theme.border_radius.sm};
      font-size: ${({ theme }) => theme.font_sizes.sm};
      letter-spacing: normal;

      &:hover {
        color: ${({ theme }) => theme.colors.fontPrimary};
        background: ${({ theme }) => theme.colors.bgHover};
      }
    }

    .ant-menu-item-selected {
      background: ${({ theme }) => theme.colors.bgHover};
      color: ${({ theme }) => theme.colors.fontPrimary};
      font-weight: ${({ theme }) => theme.font_weight.medium};
    }

    .ant-menu-item-icon {
      font-size: 14px;
      color: ${({ theme }) => theme.colors.fontSecondary};
    }

    .ant-menu-item-selected .ant-menu-item-icon {
      color: ${({ theme }) => theme.colors.primary};
    }

    .ant-menu-sub {
      background: transparent;
    }
  }
`;

const UserProfileTrigger = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.xs};
  margin-top: auto;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.border_radius.sm};
  cursor: pointer;
  letter-spacing: normal;
  transition: background ${({ theme }) => theme.transitions.fast};

  .ant-avatar {
    border-radius: ${({ theme }) => theme.border_radius.sm};
    flex-shrink: 0;
  }

  .dots-icon {
    color: ${({ theme }) => theme.colors.fontSecondary};
    flex-shrink: 0;
  }

  &:hover,
  &.ant-dropdown-open {
    background: ${({ theme }) => theme.colors.bgHover};

    .dots-icon {
      color: ${({ theme }) => theme.colors.fontPrimary};
    }
  }
`;

const DropdownHeaderContainer = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  letter-spacing: normal;

  .ant-avatar {
    border-radius: ${({ theme }) => theme.border_radius.sm};
    flex-shrink: 0;
  }
`;

const UserInfo = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  line-height: 1.25;
  letter-spacing: normal;

  .name {
    color: ${({ theme }) => theme.colors.fontPrimary};
    font-size: ${({ theme }) => theme.font_sizes.sm};
    font-weight: ${({ theme }) => theme.font_weight.medium};
    letter-spacing: normal;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .email {
    color: ${({ theme }) => theme.colors.fontTertiary};
    font-size: 11px;
    letter-spacing: normal;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;
