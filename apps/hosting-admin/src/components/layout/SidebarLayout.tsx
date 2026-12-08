import { type ReactNode, useMemo, useState } from "react";
import styled, { createGlobalStyle } from "styled-components";
import {
  Avatar,
  Button,
  Drawer,
  Dropdown,
  Grid,
  Input,
  Layout,
  Menu,
  type MenuProps,
} from "antd";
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
  IconX,
} from "@tabler/icons-react";
import { usePermissions } from "../../providers/PermissionsProvider.tsx";
import { useAuthentication } from "../../providers";

const { Sider } = Layout;
const { useBreakpoint } = Grid;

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
  onCloseMobile?: () => void;
};

const normalizeText = (text: string): string =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const collectExpandableKeys = (menuItems: MenuItemCustom[]): string[] => {
  const keys: string[] = [];
  for (const item of menuItems) {
    if (item.children && item.children.length > 0) {
      if (item.type !== "group") {
        keys.push(item.key);
      }
      keys.push(...collectExpandableKeys(item.children));
    }
  }
  return keys;
};

export const SidebarLayout = ({
  collapsed,
  onNavigateTo,
  onCloseMobile,
}: SidebarLayoutProps) => {
  const { authUser } = useAuthentication();
  const { permissions, hasPermission, loading } = usePermissions();
  const screens = useBreakpoint();

  const isMobileOrTablet = screens.lg === false;

  const [menuSearch, setMenuSearch] = useState("");
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  const handleNavigate = (pathname: string) => {
    onNavigateTo(pathname);
    if (isMobileOrTablet) {
      onCloseMobile?.();
    }
  };

  const fullName =
    `${authUser?.firstName || ""} ${authUser?.paternalSurname || ""} ${authUser?.maternalSurname || ""}`.trim() ||
    "Usuario";
  const userEmail = authUser?.email || "";
  const avatarSrc =
    authUser?.profilePhoto?.url ||
    authUser?.profilePhoto?.thumbUrl ||
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Servitec";

  const items: MenuItemCustom[] = [
    {
      label: "Inicio",
      key: "home",
      icon: <IconHome size={16} stroke={1.75} />,
      onClick: () => handleNavigate("/home"),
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
          onClick: () => handleNavigate("/users"),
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
              onClick: () => handleNavigate("/roles-and-permissions/new"),
              permission: "roles_create",
            },
            {
              label: "Lista de Roles",
              key: "roles-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => handleNavigate("/roles-and-permissions"),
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
              onClick: () => handleNavigate("/settings/general"),
              permission: "",
            },
            {
              label: "Sistema",
              key: "settings-system",
              icon: <IconServerCog size={14} stroke={1.75} />,
              onClick: () => handleNavigate("/settings/system"),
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
              onClick: () => handleNavigate("/quotations/new"),
              permission: "quotes_create",
            },
            {
              label: "Lista de cotizaciones",
              key: "quotations-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => handleNavigate("/quotations"),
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
              onClick: () => handleNavigate("/commissions/new"),
              permission: "quotes_create",
            },
            {
              label: "Lista de Comisiones",
              key: "commissions-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => handleNavigate("/commissions"),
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
              onClick: () => handleNavigate("/services-requests"),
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
          onClick: () => handleNavigate("/web-manager/contacts"),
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
              onClick: () => handleNavigate("/web-manager/sites/new"),
              permission: "client_create",
            },
            {
              label: "Lista de Clientes",
              key: "clients-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => handleNavigate("/web-manager/sites"),
              permission: "client_view_all",
            },
          ],
        },
        {
          label: "Entradas",
          key: "web-manager-entries",
          icon: <IconInbox size={16} stroke={1.75} />,
          onClick: () => handleNavigate("/web-manager/entries"),
          permission: "entry_view_all",
        },
        {
          label: "Revisión de Webs",
          key: "web-manager-reviews",
          icon: <IconSearch size={16} stroke={1.75} />,
          onClick: () => handleNavigate("/web-manager/reviews"),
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
                  onClick: () => handleNavigate("/inventory/products/new"),
                  permission: "",
                },
                {
                  label: "Lista de Productos",
                  key: "inventory-products-list",
                  icon: <IconList size={14} stroke={1.75} />,
                  onClick: () => handleNavigate("/inventory/products"),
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
                  onClick: () => handleNavigate("/inventory/branches/new"),
                  permission: "",
                },
                {
                  label: "Lista de Sedes",
                  key: "inventory-branches-list",
                  icon: <IconList size={14} stroke={1.75} />,
                  onClick: () => handleNavigate("/inventory/branches"),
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
              onClick: () => handleNavigate("/suppliers/new"),
              permission: "suppliers_create",
            },
            {
              label: "Lista de Proveedores",
              key: "suppliers-list",
              icon: <IconList size={14} stroke={1.75} />,
              onClick: () => handleNavigate("/suppliers"),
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
              onClick: () => handleNavigate("/assistances/assistance"),
              permission: "assist_mark_self",
            },
            {
              label: "Lista de asistencias",
              key: "assistances-list",
              icon: <IconClipboardList size={14} stroke={1.75} />,
              onClick: () => handleNavigate("/assistances"),
              permission: "assist_view_all",
            },
          ],
        },
        {
          label: "Partes Diarios",
          key: "daily-reports",
          icon: <IconClipboardList size={16} stroke={1.75} />,
          onClick: () => handleNavigate("/daily-reports"),
          permission: "daily_reports_view",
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
                  onClick: () => handleNavigate("/tools/qr-generator/new"),
                  permission: "",
                },
                {
                  label: "Lista de Códigos QR",
                  key: "tool-qr-list",
                  icon: <IconList size={14} stroke={1.75} />,
                  onClick: () => handleNavigate("/tools/qr-generator"),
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
          <Avatar shape="square" size={32} src={avatarSrc}>
            {fullName.charAt(0).toUpperCase()}
          </Avatar>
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
      onClick: () => handleNavigate("/profile"),
    },
    {
      key: "notifications",
      icon: <IconNotification size={16} stroke={1.75} />,
      label: "Notificaciones",
      onClick: () => handleNavigate("/notifications"),
    },
    { type: "divider" },
    {
      key: "logout",
      danger: true,
      icon: <IconLogout size={16} stroke={1.75} />,
      label: "Cerrar sesión",
    },
  ];

  const filterByPermission = (
    menuItems: MenuItemCustom[]
  ): MenuItemCustom[] => {
    const result: MenuItemCustom[] = [];

    for (const item of menuItems) {
      if (
        item.permission &&
        item.permission !== "" &&
        !hasPermission(item.permission)
      ) {
        continue;
      }

      if (item.children) {
        const authorizedChildren = filterByPermission(item.children);
        if (authorizedChildren.length === 0) continue;
        result.push({
          ...item,
          children: authorizedChildren,
        });
      } else {
        result.push(item);
      }
    }

    return result;
  };

  const filterBySearch = (
    menuItems: MenuItemCustom[],
    query: string
  ): MenuItemCustom[] => {
    if (!query) return menuItems;

    const result: MenuItemCustom[] = [];

    for (const item of menuItems) {
      const labelMatches = normalizeText(item.label).includes(query);

      if (item.children) {
        if (labelMatches) {
          result.push(item);
        } else {
          const matchingChildren = filterBySearch(item.children, query);
          if (matchingChildren.length > 0) {
            result.push({
              ...item,
              children: matchingChildren,
            });
          }
        }
      } else if (labelMatches) {
        result.push(item);
      }
    }

    return result;
  };

  const toAntMenuItems = (menuItems: MenuItemCustom[]): AntMenuItem[] =>
    menuItems.map(({ permission: _permission, children, type, ...rest }) => {
      if (children) {
        return {
          ...rest,
          ...(type ? { type } : {}),
          children: toAntMenuItems(children),
        };
      }
      return rest;
    });

  const authorizedRawItems = useMemo(
    () => filterByPermission(items),
    [permissions]
  );

  const normalizedQuery = normalizeText(menuSearch.trim());

  const { menuItems, searchOpenKeys } = useMemo(() => {
    const searched = filterBySearch(authorizedRawItems, normalizedQuery);
    return {
      menuItems: toAntMenuItems(searched),
      searchOpenKeys: normalizedQuery ? collectExpandableKeys(searched) : [],
    };
  }, [authorizedRawItems, normalizedQuery]);

  if (loading) return null;

  const sidebarBody = (
    <SidebarContent $collapsed={!isMobileOrTablet && collapsed}>
      <TopbarHeader>
        <LogoContainer>
          <LogoImg src="/logo-servitec.png" alt="Servitec Perú Logo" />
          <VersionBadge>v0.0.2</VersionBadge>
        </LogoContainer>

        <HeaderActions>
          <IconButton
            icon={<IconBell size={16} stroke={1.75} />}
            onClick={() => handleNavigate("/notifications")}
            title="Notificaciones"
          />
          {isMobileOrTablet && (
            <IconButton
              icon={<IconX size={16} stroke={1.75} />}
              onClick={onCloseMobile}
              title="Cerrar menú"
            />
          )}
        </HeaderActions>
      </TopbarHeader>

      <SearchBox>
        <Input
          size="middle"
          placeholder="Buscar módulo..."
          value={menuSearch}
          onChange={(e) => setMenuSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setMenuSearch("");
          }}
          prefix={<IconSearch size={15} stroke={1.75} />}
          suffix={
            menuSearch ? (
              <ClearSearchBtn
                type="button"
                onClick={() => setMenuSearch("")}
                title="Limpiar búsqueda"
              >
                <IconX size={13} stroke={2} />
              </ClearSearchBtn>
            ) : null
          }
        />
      </SearchBox>

      <MenuContainer>
        {menuItems.length > 0 ? (
          <Menu
            defaultSelectedKeys={["home"]}
            mode="inline"
            items={menuItems}
            inlineIndent={12}
            openKeys={normalizedQuery ? searchOpenKeys : openKeys}
            onOpenChange={(keys) => {
              if (!normalizedQuery) setOpenKeys(keys);
            }}
          />
        ) : (
          <EmptySearchState>
            No se encontraron módulos para "{menuSearch}"
          </EmptySearchState>
        )}
      </MenuContainer>

      <Dropdown
        menu={{ items: userDropdownItems }}
        trigger={["click"]}
        align={
          isMobileOrTablet
            ? { points: ["bl", "tl"], offset: [0, -6] }
            : { points: ["bl", "br"], offset: [8, 0] }
        }
        overlayClassName="servitec-user-dropdown"
      >
        <UserProfileTrigger role="button" tabIndex={0}>
          <Avatar shape="square" size={32} src={avatarSrc}>
            {fullName.charAt(0).toUpperCase()}
          </Avatar>
          <UserInfo>
            <span className="name">{fullName}</span>
            <span className="email">{userEmail}</span>
          </UserInfo>
          <IconDotsVertical size={16} stroke={1.75} className="dots-icon" />
        </UserProfileTrigger>
      </Dropdown>
    </SidebarContent>
  );

  return (
    <>
      <UserDropdownGlobalStyles />
      <MobileDrawerGlobalStyles />

      {isMobileOrTablet ? (
        <Drawer
          placement="left"
          open={!collapsed}
          onClose={onCloseMobile}
          width={276}
          closable={false}
          rootClassName="servitec-mobile-drawer"
          styles={{ body: { padding: 0 } }}
        >
          {sidebarBody}
        </Drawer>
      ) : (
        <StyledSider
          width={260}
          collapsed={collapsed}
          collapsedWidth={0}
          trigger={null}
        >
          {sidebarBody}
        </StyledSider>
      )}
    </>
  );
};

const MobileDrawerGlobalStyles = createGlobalStyle`
  .servitec-mobile-drawer {
    .ant-drawer-content {
      background: ${({ theme }) => theme.colors.bgPrimary} !important;
      border-right: 1px solid ${({ theme }) => theme.colors.border};
    }

    .ant-drawer-body {
      padding: 0 !important;
      height: 100%;
      overflow: hidden;
    }
  }
`;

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

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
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

const SearchBox = styled.div`
  padding: ${({ theme }) => `${theme.spacing.xs} 0 ${theme.spacing.sm}`};
  letter-spacing: normal;

  .ant-input-affix-wrapper {
    background: ${({ theme }) => theme.colors.bgTertiary};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.border_radius.sm};
    padding: 5px 10px;
    letter-spacing: normal;
    transition:
      border-color ${({ theme }) => theme.transitions.fast},
      background ${({ theme }) => theme.transitions.fast};

    &:hover,
    &:focus-within {
      border-color: ${({ theme }) => theme.colors.borderHover};
      background: ${({ theme }) => theme.colors.bgSecondary};
      box-shadow: none;
    }

    .ant-input-prefix {
      color: ${({ theme }) => theme.colors.fontTertiary};
      margin-inline-end: 8px;
    }

    input.ant-input {
      background: transparent;
      color: ${({ theme }) => theme.colors.fontPrimary};
      font-size: ${({ theme }) => theme.font_sizes.sm};
      letter-spacing: normal;

      &::placeholder {
        color: ${({ theme }) => theme.colors.fontTertiary};
      }
    }
  }
`;

const ClearSearchBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.fontTertiary};
  padding: 2px;
  border-radius: ${({ theme }) => theme.border_radius.xs};
  cursor: pointer;

  &:hover {
    color: ${({ theme }) => theme.colors.fontPrimary};
    background: ${({ theme }) => theme.colors.bgHover};
  }
`;

const EmptySearchState = styled.div`
  padding: 24px 12px;
  text-align: center;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.fontTertiary};
  letter-spacing: normal;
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
