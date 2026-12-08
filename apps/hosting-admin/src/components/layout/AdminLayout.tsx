import { type ReactNode, useEffect, useState } from "react";
import { Grid } from "antd";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import { Layout, Spin } from "../ui";
import { SidebarLayout } from "./SidebarLayout.tsx";
import { HeaderLayout } from "./HeaderLayout.tsx";
import { BreadcrumbLayout } from "./Breadcrumb.tsx";

const { Content } = Layout;
const { useBreakpoint } = Grid;

type AdminLayoutProps = {
  children: ReactNode;
  isLoading?: boolean;
};

export const AdminLayout = ({
  children,
  isLoading = false,
}: AdminLayoutProps) => {
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const isMobileOrTablet = screens.lg === false;

  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (screens.lg !== undefined) {
      setCollapsed(!screens.lg);
    }
  }, [screens.lg]);

  const onNavigateTo = (url: string) => {
    navigate(url);
  };

  return (
    <Spin tip="Cargando..." spinning={isLoading}>
      <LayoutContainer>
        <SidebarLayout
          collapsed={collapsed}
          onNavigateTo={onNavigateTo}
          onCloseMobile={() => {
            if (isMobileOrTablet) setCollapsed(true);
          }}
        />

        <MainWrapper>
          <HeaderLayout collapsed={collapsed} setCollapsed={setCollapsed} />
          <StyledContent>
            <BreadcrumbLayout />
            <div className="site-layout-content">{children}</div>
          </StyledContent>
        </MainWrapper>
      </LayoutContainer>
    </Spin>
  );
};

const LayoutContainer = styled(Layout)`
  width: 100%;
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.bgPrimary};
  display: flex;
  flex-direction: row;
`;

const MainWrapper = styled(Layout)`
  flex: 1;
  min-width: 0;
  background: ${({ theme }) => theme.colors.bgSecondary};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.border_radius.xl};
  margin: ${({ theme }) => theme.spacing.sm};
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - (${({ theme }) => theme.spacing.sm} * 2));
  box-shadow: ${({ theme }) => theme.shadows.sm};
  transition:
    background ${({ theme }) => theme.transitions.normal},
    border-color ${({ theme }) => theme.transitions.normal};

  @media (max-width: 991px) {
    margin: 0;
    border-radius: 0;
    border-inline: none;
    min-height: 100vh;
  }
`;

const StyledContent = styled(Content)`
  padding: ${({ theme }) => theme.spacing.lg};

  .site-layout-content {
    background: transparent;
    min-height: 280px;
  }

  @media (max-width: 768px) {
    padding: ${({ theme }) => theme.spacing.md};
  }
`;
