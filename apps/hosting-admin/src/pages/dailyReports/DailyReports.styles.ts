import styled, { css } from "styled-components";
import { Title } from "../../components";

export const HeaderBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
`;

export const TitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

export const PageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    letter-spacing: normal !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;

export const Subtitle = styled.span`
  ${({ theme }) => css`
    font-size: 13px;
    letter-spacing: normal;
    color: ${theme.colors.fontSecondary};
  `}
`;

export const ActionsGroup = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;

  @media (max-width: 640px) {
    width: 100%;

    button {
      flex: 1 1 auto;
    }
  }
`;

export const SectionCard = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 18px;
  `}
`;

export const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

export const FieldLabel = styled.span`
  ${({ theme }) => css`
    color: ${theme.colors.fontSecondary};
    font-size: 13px;
    font-weight: 500;
  `}
`;

export const SummaryCard = styled.button<{ $active?: boolean; $color: string }>`
  ${({ theme, $active, $color }) => css`
    display: flex;
    align-items: center;
    text-align: left;
    gap: 14px;
    width: 100%;
    padding: 18px;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${$active ? $color : theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    box-shadow: ${$active ? `inset 0 0 0 1px ${$color}` : "none"};
    cursor: pointer;
    transition: border-color 0.2s ease;

    &:hover {
      border-color: ${$color};
    }
  `}
`;

export const SummaryIcon = styled.div<{ $color: string }>`
  ${({ $color }) => css`
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    border-radius: 12px;
    color: ${$color};
    background: color-mix(in srgb, ${$color} 12%, transparent);
  `}
`;

export const SummaryContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

export const SummaryLabel = styled.span`
  ${({ theme }) => css`
    font-size: 13px;
    color: ${theme.colors.fontSecondary};
  `}
`;

export const SummaryValue = styled.strong<{ $color?: string }>`
  ${({ theme, $color }) => css`
    font-size: 28px;
    line-height: 1.2;
    color: ${$color || theme.colors.fontPrimary};
  `}
`;

export const CenterBox = styled.div`
  min-height: 360px;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const TableHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
`;
