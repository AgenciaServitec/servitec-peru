import { IconRefresh } from "@tabler/icons-react";
import styled, { css } from "styled-components";
import { Alert, AssistanceView, Button, Col, Spin } from "../../../components";
import { useAssistance, useDefaultFirestoreProps } from "../../../hooks";
import { ModalProvider } from "../../../providers";

export const AssistanceIntegration = () => (
  <ModalProvider>
    <FullWidthHost>
      <AssistanceIntegrationInner />
    </FullWidthHost>
  </ModalProvider>
);

const AssistanceIntegrationInner = () => {
  const { assignCreateProps } = useDefaultFirestoreProps();
  const assistance = useAssistance(assignCreateProps);

  if (assistance.loadingLocation) {
    return (
      <CenterBox>
        <Spin size="large" />
        <LoadingText>Obteniendo ubicación GPS...</LoadingText>
      </CenterBox>
    );
  }

  if (assistance.locationError) {
    return (
      <CenterBox>
        <Col xs={24} sm={18} md={12} lg={10}>
          <ErrorCard>
            <Alert
              message="No se pudo verificar tu ubicación"
              description={assistance.locationError}
              type="error"
              showIcon
            />
            <Button
              type="primary"
              size="large"
              block
              icon={<IconRefresh size={18} stroke={1.85} />}
              onClick={assistance.refreshLocation}
            >
              Reintentar ubicación
            </Button>
          </ErrorCard>
        </Col>
      </CenterBox>
    );
  }

  return <AssistanceView {...assistance} />;
};

const FullWidthHost = styled.div`
  width: 100%;
  min-width: 100%;
  flex: 1 1 100%;
  align-self: stretch;
  justify-self: stretch;
  display: flex;
  flex-direction: column;
`;

const CenterBox = styled.div`
  min-height: 420px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 20px;
`;

const LoadingText = styled.span`
  ${({ theme }) => css`
    color: ${theme.colors.fontSecondary};
    font-size: ${theme.font_sizes.sm};
    letter-spacing: normal;
  `}
`;

const ErrorCard = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  `}
`;
