import React, { useState } from "react";
import {
  IconBuildingBank,
  IconCalendarEvent,
  IconCheck,
  IconClock,
  IconCoin,
  IconCopy,
  IconCreditCard,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import styled, { css } from "styled-components";

interface TotalCardProps {
  total: number;
  normalPay: number;
  sundayMinutes: number;
  sundayPayment: number;
  lunchBonus: number;
  lunchFalseCount: number;
  foodVoucher?: number;
  grandTotal: number;
  payPerMinute?: number;
  accountNumber?: string;
  currentAccountCode?: string;
  isCapture?: boolean;
}

export const TotalCard: React.FC<TotalCardProps> = ({
  total,
  normalPay,
  sundayMinutes,
  sundayPayment,
  lunchBonus,
  lunchFalseCount,
  foodVoucher,
  grandTotal,
  payPerMinute,
  accountNumber,
  currentAccountCode,
  isCapture = false,
}) => {
  const [copiedField, setCopiedField] = useState<"account" | "code" | null>(
    null
  );

  const handleCopy = async (value: string, field: "account" | "code") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Error al copiar:", err);
    }
  };

  const hasBankDetails = Boolean(accountNumber || currentAccountCode);

  return (
    <Card $isCapture={isCapture} $hasBankDetails={hasBankDetails}>
      {/* Columna 1: Resumen y desglose */}
      <SectionBlock>
        <CardHeader>
          <HeaderTitle>Total trabajado: {total} min</HeaderTitle>
        </CardHeader>

        <MetricsList>
          <MetricRow>
            <MetricLabel>
              <IconCoin size={15} stroke={1.75} />
              <span>Tarifa por minuto</span>
            </MetricLabel>
            <MetricValue>{payPerMinute ?? 0}</MetricValue>
          </MetricRow>

          <MetricRow>
            <MetricLabel>
              <IconClock size={15} stroke={1.75} />
              <span>Pago normal</span>
            </MetricLabel>
            <MetricValue>S/ {normalPay.toFixed(2)}</MetricValue>
          </MetricRow>

          {sundayMinutes > 0 && (
            <MetricRow>
              <MetricLabel>
                <IconCalendarEvent size={15} stroke={1.75} />
                <span>Domingo ({sundayMinutes}m × 0.08333)</span>
              </MetricLabel>
              <MetricValue>S/ {sundayPayment.toFixed(2)}</MetricValue>
            </MetricRow>
          )}

          {lunchBonus > 0 && (
            <MetricRow>
              <MetricLabel>
                <IconToolsKitchen2 size={15} stroke={1.75} />
                <span>
                  Almuerzo ({lunchFalseCount} × S/{foodVoucher})
                </span>
              </MetricLabel>
              <MetricValue>S/ {lunchBonus.toFixed(2)}</MetricValue>
            </MetricRow>
          )}
        </MetricsList>
      </SectionBlock>

      {/* Columna 2: Datos bancarios */}
      {hasBankDetails && (
        <BankDetails $isCapture={isCapture}>
          {accountNumber && (
            <AccountRow>
              <AccountInfo>
                <span className="bank-label">
                  <IconCreditCard size={14} stroke={1.75} />
                  Nro. de Cuenta
                </span>
                <span className="bank-value">{accountNumber}</span>
              </AccountInfo>
              {!isCapture && (
                <CopyButton
                  type="button"
                  onClick={() => handleCopy(accountNumber, "account")}
                >
                  {copiedField === "account" ? (
                    <>
                      <IconCheck size={14} stroke={2} />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <IconCopy size={14} stroke={1.75} />
                      <span>Copiar</span>
                    </>
                  )}
                </CopyButton>
              )}
            </AccountRow>
          )}

          {currentAccountCode && (
            <AccountRow>
              <AccountInfo>
                <span className="bank-label">
                  <IconBuildingBank size={14} stroke={1.75} />
                  Código de Cuenta (CCI)
                </span>
                <span className="bank-value">{currentAccountCode}</span>
              </AccountInfo>
              {!isCapture && (
                <CopyButton
                  type="button"
                  onClick={() => handleCopy(currentAccountCode, "code")}
                >
                  {copiedField === "code" ? (
                    <>
                      <IconCheck size={14} stroke={2} />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <IconCopy size={14} stroke={1.75} />
                      <span>Copiar</span>
                    </>
                  )}
                </CopyButton>
              )}
            </AccountRow>
          )}
        </BankDetails>
      )}

      {/* Columna 3: Total final */}
      <TotalBox $isCapture={isCapture}>
        <span className="total-caption">Total a pagar</span>
        <TotalText>S/ {grandTotal.toFixed(2)}</TotalText>
      </TotalBox>
    </Card>
  );
};

const Card = styled.div<{ $isCapture: boolean; $hasBankDetails: boolean }>`
  ${({ theme, $isCapture, $hasBankDetails }) => css`
    width: 100%;
    height: ${$isCapture ? "100%" : "auto"};
    border-radius: ${theme.border_radius.lg};
    padding: 20px;
    margin-top: ${$isCapture ? "0" : "4px"};
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    box-shadow: ${theme.shadows.sm};
    font-variant-numeric: tabular-nums;
    transition: border-color ${theme.transitions.fast};

    ${$isCapture
      ? css`
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 16px;
        `
      : css`
          display: grid;
          grid-template-columns: ${$hasBankDetails
            ? "minmax(260px, 1.15fr) minmax(260px, 1.15fr) minmax(210px, 0.85fr)"
            : "1fr minmax(220px, 300px)"};
          align-items: center;
          gap: 24px;
        `}

    &:hover {
      border-color: ${theme.colors.borderHover};
    }

    @media (max-width: 1024px) {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 16px;
      padding: 16px;
    }
  `}
`;

const SectionBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
`;

const CardHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    padding-bottom: 10px;
    border-bottom: 1px solid ${theme.colors.divider};
  `}
`;

const HeaderTitle = styled.h4`
  ${({ theme }) => css`
    margin: 0;
    font-size: 16px;
    color: ${theme.colors.fontPrimary};
    font-weight: ${theme.font_weight.semibold};
    line-height: 1.3;
  `}
`;

const MetricsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const MetricRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const MetricLabel = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: ${theme.colors.fontSecondary};

    svg {
      color: ${theme.colors.fontTertiary};
      flex-shrink: 0;
    }
  `}
`;

const MetricValue = styled.span`
  ${({ theme }) => css`
    font-size: 13px;
    font-weight: ${theme.font_weight.medium};
    color: ${theme.colors.fontPrimary};
    white-space: nowrap;
  `}
`;

const BankDetails = styled.div<{ $isCapture: boolean }>`
  ${({ theme, $isCapture }) => css`
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 12px;
    min-width: 0;

    ${$isCapture
      ? css`
          padding-top: 12px;
          border-top: 1px solid ${theme.colors.divider};
        `
      : css`
          padding-inline: 24px;
          border-inline: 1px solid ${theme.colors.divider};
        `}

    @media (max-width: 1024px) {
      padding-inline: 0;
      padding-top: 12px;
      border-inline: none;
      border-top: 1px solid ${theme.colors.divider};
    }
  `}
`;

const AccountRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
`;

const AccountInfo = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;

    .bank-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      color: ${theme.colors.fontTertiary};
    }

    .bank-value {
      font-size: 13px;
      font-weight: ${theme.font_weight.medium};
      color: ${theme.colors.fontPrimary};
      word-break: break-all;
    }
  `}
`;

const CopyButton = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 10px;
    border-radius: ${theme.border_radius.sm};
    border: 1px solid ${theme.colors.border};
    background: transparent;
    color: ${theme.colors.fontSecondary};
    font-size: 12px;
    font-weight: ${theme.font_weight.medium};
    cursor: pointer;
    flex-shrink: 0;
    transition: all ${theme.transitions.fast};

    &:hover {
      background: ${theme.colors.bgHover};
      color: ${theme.colors.fontPrimary};
      border-color: ${theme.colors.borderHover};
    }
  `}
`;

const TotalBox = styled.div<{ $isCapture: boolean }>`
  ${({ theme, $isCapture }) => css`
    display: flex;
    padding: 14px 16px;
    border-radius: ${theme.border_radius.md};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};

    ${$isCapture
      ? css`
          flex-direction: row;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
        `
      : css`
          flex-direction: column;
          align-items: flex-end;
          justify-content: center;
          gap: 4px;
          height: 100%;
        `}

    .total-caption {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      font-weight: ${theme.font_weight.medium};
      color: ${theme.colors.fontSecondary};
    }

    @media (max-width: 1024px) {
      flex-direction: row;
      align-items: baseline;
      justify-content: space-between;
      height: auto;
    }
  `}
`;

const TotalText = styled.span`
  font-size: 24px;
  color: #4ade80;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
`;
