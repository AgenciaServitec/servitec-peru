import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  IconCalculator,
  IconCalendar,
  IconCamera,
  IconCheck,
  IconEraser,
  IconX,
} from "@tabler/icons-react";
import { DatePicker, Spin } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { toBlob } from "html-to-image";
import { capitalize } from "lodash";
import styled, { css, useTheme } from "styled-components";
import { Button, useNotification } from "../../components";
import {
  AdminAssistancesTable,
  calcularTotales,
  RangeLabel,
  TotalCard,
} from "./_utils";

const { RangePicker } = DatePicker;

const getDefaultRange = (): [Dayjs, Dayjs] => {
  const today = dayjs();
  const lastFriday =
    today.day() >= 5 ? today.day(5) : today.day(5).subtract(7, "day");
  const previousSunday = lastFriday.subtract(5, "day");

  return [previousSunday, lastFriday];
};

interface UserAssistancesTableProps {
  selectedUser: any;
  loadingAssistances: boolean;
  userAssistances: any[];
  onClose?: () => void;
}

export const UserAssistancesTable: React.FC<UserAssistancesTableProps> = ({
  selectedUser,
  loadingAssistances,
  userAssistances,
  onClose,
}) => {
  const theme = useTheme();
  const { notification } = useNotification();
  const captureRef = useRef<HTMLDivElement | null>(null);

  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>(() =>
    getDefaultRange()
  );
  const [totales, setTotales] = useState<any>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  const [startDate, endDate] = dateRange;

  useEffect(() => {
    setTotales(null);
  }, [dateRange, selectedUser, userAssistances]);

  const fullUserName = useMemo(() => {
    if (!selectedUser) return "";
    return [
      selectedUser.firstName,
      selectedUser.paternalSurname,
      selectedUser.maternalSurname,
    ]
      .filter(Boolean)
      .map((part) => capitalize(part))
      .join(" ");
  }, [selectedUser]);

  const filtered = useMemo(() => {
    if (!startDate || !endDate) return userAssistances;
    const start = startDate.startOf("day").valueOf();
    const end = endDate.endOf("day").valueOf();

    return userAssistances.filter((a) => {
      const date =
        a.createAt?.toMillis?.() ?? new Date(a.createAtString ?? "").getTime();
      return date >= start && date <= end;
    });
  }, [startDate, endDate, userAssistances]);

  const captureTotales = useMemo(() => {
    if (totales) return totales;
    if (!selectedUser || filtered.length === 0) return null;
    return calcularTotales(filtered, selectedUser);
  }, [totales, filtered, selectedUser]);

  const onDateRangeChange = (
    dates: [Dayjs | null, Dayjs | null] | null
  ): void => {
    setDateRange(dates ?? [null, null]);
  };

  const handleClear = (): void => {
    setDateRange(getDefaultRange());
    setTotales(null);
  };

  const handleCalc = (): void => {
    setTotales(calcularTotales(filtered, selectedUser));
  };

  const handleCopyScreenshot = async (): Promise<void> => {
    if (!captureRef.current || isCapturing) return;

    try {
      setIsCapturing(true);

      await new Promise((resolve) => setTimeout(resolve, 150));

      const blob = await toBlob(captureRef.current, {
        pixelRatio: 2,
        backgroundColor: theme.colors.bgPrimary,
        style: {
          padding: "24px",
          borderRadius: "14px",
        },
      });

      if (!blob) {
        throw new Error("No se pudo generar la imagen");
      }

      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": blob,
        }),
      ]);

      setCopiedSuccess(true);
      notification({
        type: "success",
        title: "Imagen copiada al portapapeles",
        description: "Ya puedes pegarla directamente en WhatsApp (Ctrl + V).",
      });

      setTimeout(() => setCopiedSuccess(false), 2500);
    } catch (error) {
      notification({
        type: "error",
        title: "No se pudo copiar la imagen",
        description: "Verifica los permisos del portapapeles en tu navegador.",
      });
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <ExtensionWrapper>
      <ConnectorRail>
        <ConnectorPill>Detalle de asistencias</ConnectorPill>
      </ConnectorRail>

      <DepthPanel>
        <TopControlsBar>
          <RangePickerWrapper>
            <RangePicker
              value={dateRange}
              placeholder={["Desde", "Hasta"]}
              prefix={<IconCalendar size={17} stroke={1.75} />}
              suffixIcon={null}
              size="large"
              format="DD/MM/YYYY"
              onChange={onDateRangeChange}
              allowClear
              style={{ width: "100%" }}
            />
          </RangePickerWrapper>

          <ActionGroup $hasClose={Boolean(onClose)}>
            <Button
              size="large"
              icon={<IconEraser size={17} stroke={1.75} />}
              onClick={handleClear}
            >
              Limpiar
            </Button>

            <Button
              size="large"
              icon={
                copiedSuccess ? (
                  <IconCheck size={17} stroke={2} />
                ) : (
                  <IconCamera size={17} stroke={1.75} />
                )
              }
              loading={isCapturing}
              onClick={handleCopyScreenshot}
              disabled={loadingAssistances || filtered.length === 0}
            >
              {copiedSuccess ? "Copiado" : "Copiar imagen"}
            </Button>

            {onClose && (
              <CloseButton
                type="button"
                onClick={onClose}
                title="Cerrar panel de asistencias"
              >
                <IconX size={18} stroke={1.75} />
              </CloseButton>
            )}
          </ActionGroup>
        </TopControlsBar>

        <CaptureArea ref={captureRef} $isCapturing={isCapturing}>
          {isCapturing && captureTotales && (
            <CaptureLeftColumn>
              <TotalCard
                {...captureTotales}
                foodVoucher={selectedUser?.foodVoucher}
                accountNumber={selectedUser?.accountNumber}
                currentAccountCode={selectedUser?.currentAccountCode}
                payPerMinute={selectedUser?.payPerMinute}
                isCapture
              />
            </CaptureLeftColumn>
          )}

          <CaptureRightColumn>
            <ReportHeader>
              <UserMeta>
                <h3 className="user-title">{fullUserName}</h3>
              </UserMeta>

              <RangeBadge>
                <RangeLabel startDate={startDate} endDate={endDate} />
              </RangeBadge>
            </ReportHeader>

            {loadingAssistances ? (
              <LoadingBox>
                <Spin size="default" />
                <span>Cargando asistencias...</span>
              </LoadingBox>
            ) : (
              <AdminAssistancesTable
                assistances={filtered}
                disablePagination={isCapturing}
              />
            )}
          </CaptureRightColumn>
        </CaptureArea>

        {!loadingAssistances && (
          <FooterSection>
            <Button
              block
              type="primary"
              size="large"
              icon={<IconCalculator size={18} stroke={1.75} />}
              onClick={handleCalc}
            >
              Calcular
            </Button>

            {totales && (
              <TotalCard
                {...totales}
                foodVoucher={selectedUser?.foodVoucher}
                accountNumber={selectedUser?.accountNumber}
                currentAccountCode={selectedUser?.currentAccountCode}
                payPerMinute={selectedUser?.payPerMinute}
              />
            )}
          </FooterSection>
        )}
      </DepthPanel>
    </ExtensionWrapper>
  );
};

const ExtensionWrapper = styled.section`
  position: relative;
  width: 100%;
  margin-top: 8px;
  padding-top: 14px;
  scroll-margin-top: 20px;
`;

const ConnectorRail = styled.div`
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: -11px;
  z-index: 2;

  &::before {
    content: "";
    position: absolute;
    top: -14px;
    left: 50%;
    transform: translateX(-50%);
    width: 2px;
    height: 14px;
    background: linear-gradient(
      to bottom,
      transparent,
      ${({ theme }) => theme.colors.borderHover}
    );
  }
`;

const ConnectorPill = styled.span`
  ${({ theme }) => css`
    padding: 2px 12px;
    font-size: 11px;
    font-weight: ${theme.font_weight.semibold};
    text-transform: uppercase;
    color: ${theme.colors.fontSecondary};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.full};
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  `}
`;

const DepthPanel = styled.div`
  ${({ theme }) => css`
    position: relative;
    width: 100%;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-top-color: ${theme.colors.borderHover};
    border-radius: ${theme.border_radius.lg};
    padding: 24px 20px 20px;
    box-shadow:
      0 4px 12px -2px rgba(0, 0, 0, 0.08),
      0 1px 3px rgba(0, 0, 0, 0.04);
    display: flex;
    flex-direction: column;
    gap: 18px;

    @media (max-width: 640px) {
      padding: 20px 12px 14px;
      gap: 14px;
    }
  `}
`;

const TopControlsBar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }
`;

const RangePickerWrapper = styled.div`
  flex: 1;
  min-width: 0;

  @media (max-width: 480px) {
    .ant-picker {
      padding-inline: 8px;
    }

    .ant-picker-input > input {
      font-size: 13px;
    }
  }
`;

const ActionGroup = styled.div<{ $hasClose: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  @media (max-width: 768px) {
    display: grid;
    grid-template-columns: ${({ $hasClose }) =>
      $hasClose ? "1fr 1fr 40px" : "1fr 1fr"};
    width: 100%;
    gap: 8px;

    button {
      width: 100%;
      min-width: 0;
      padding-inline: 10px;
    }
  }
`;

const CloseButton = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: ${theme.border_radius.sm};
    border: 1px solid ${theme.colors.border};
    background: transparent;
    color: ${theme.colors.fontSecondary};
    cursor: pointer;
    transition: all ${theme.transitions.fast};

    &:hover {
      background: ${theme.colors.bgHover};
      color: ${theme.colors.fontPrimary};
      border-color: ${theme.colors.borderHover};
    }
  `}
`;

const CaptureArea = styled.div<{ $isCapturing: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;

  ${({ $isCapturing }) =>
    $isCapturing &&
    css`
      display: grid;
      grid-template-columns: 350px 1fr;
      align-items: stretch;
      gap: 20px;
      width: 1460px;
      min-width: 1460px;
    `}
`;

const CaptureLeftColumn = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const CaptureRightColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  width: 100%;
`;

const ReportHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding-bottom: 12px;
    border-bottom: 1px solid ${theme.colors.divider};

    @media (max-width: 640px) {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }
  `}
`;

const UserMeta = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: 2px;

    .user-title {
      margin: 0;
      font-size: 18px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
      line-height: 1.25;
      word-break: break-word;
    }
  `}
`;

const RangeBadge = styled.div`
  ${({ theme }) => css`
    padding: 6px 12px;
    border-radius: ${theme.border_radius.sm};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    color: ${theme.colors.fontSecondary};
    font-size: 13px;

    p,
    span,
    h1,
    h2,
    h3,
    h4 {
      margin: 0 !important;
      font-size: 13px !important;
      font-style: normal !important;
      font-weight: ${theme.font_weight.medium} !important;
      color: ${theme.colors.fontSecondary} !important;
    }

    @media (max-width: 640px) {
      width: 100%;
      padding: 8px 10px;
    }
  `}
`;

const LoadingBox = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 40px 16px;
    color: ${theme.colors.fontSecondary};
    font-size: ${theme.font_sizes.sm};
  `}
`;

const FooterSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  width: 100%;
`;
