import React from "react";
import { IconInboxOff, IconWorld } from "@tabler/icons-react";
import dayjs from "dayjs";
import { motion } from "framer-motion";
import styled, { css, keyframes } from "styled-components";
import { CATEGORY_LABELS } from "../../../data-list";

interface RenderBubblesProps {
  handleOpenDrawer: (ticket: any) => void;
  entries: any[];
  sites: any[];
}

const getCategoryColor = (category?: string): string => {
  switch (category?.toLowerCase()) {
    case "claim":
      return "#E11D48";
    case "complaints_book":
      return "#7C3AED";
    case "suggestion":
      return "#059669";
    case "contact":
    default:
      return "#2563EB";
  }
};

export const RenderBubbles: React.FC<RenderBubblesProps> = ({
  handleOpenDrawer,
  entries,
  sites,
}) => {
  if (!entries || entries.length === 0) {
    return (
      <EmptyContainer>
        <IconInboxOff size={34} stroke={1.5} />
        <p className="title">No hay entradas con los filtros seleccionados</p>
        <span className="subtitle">
          Prueba cambiando el estado, tipo de entrada o limpiando el buscador.
        </span>
      </EmptyContainer>
    );
  }

  return (
    <AnimatedBorderFrame>
      <BubbleSandboxContainer>
        <BubblesGrid>
          {entries.map((ticket, index) => {
            const site = sites?.find((s) => s.id === ticket.siteId);
            const siteLogo = site?.branding?.logo?.url;
            const primaryColor = site?.branding?.primaryColor || "#2563EB";
            const categoryColor = getCategoryColor(ticket.category);
            const createdAt = ticket.createAt?.toDate
              ? dayjs(ticket.createAt.toDate()).format("DD/MM · HH:mm")
              : "";

            const floatDuration = 3.2 + (index % 4) * 0.45;
            const floatDelay = (index % 5) * 0.25;

            return (
              <BubbleMotionItem
                key={ticket.id}
                layout
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22 }}
              >
                <BubbleCircle
                  $primaryColor={primaryColor}
                  onClick={() => handleOpenDrawer(ticket)}
                  animate={{ y: [0, -6, 0] }}
                  transition={{
                    y: {
                      repeat: Infinity,
                      duration: floatDuration,
                      delay: floatDelay,
                      ease: "easeInOut",
                    },
                  }}
                  whileHover={{ scale: 1.04, y: -8 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <LogoWrapper>
                    {siteLogo ? (
                      <SiteLogoImg src={siteLogo} alt={site?.name || "Sitio"} />
                    ) : (
                      <FallbackLogo>
                        <IconWorld size={17} stroke={2} />
                      </FallbackLogo>
                    )}
                  </LogoWrapper>

                  <CategoryInnerBadge $bg={categoryColor}>
                    {CATEGORY_LABELS[ticket.category]?.label || "Contacto"}
                  </CategoryInnerBadge>

                  <ClientName title={ticket.client?.fullName}>
                    {ticket.client?.fullName || "Sin nombre"}
                  </ClientName>

                  <HostnameLabel title={ticket.hostname}>
                    {ticket.hostname || site?.name || "Sin dominio"}
                  </HostnameLabel>

                  {createdAt && <DateCaption>{createdAt}</DateCaption>}
                </BubbleCircle>
              </BubbleMotionItem>
            );
          })}
        </BubblesGrid>
      </BubbleSandboxContainer>
    </AnimatedBorderFrame>
  );
};

const borderSpin = keyframes`
    0% {
        transform: translate(-50%, -50%) rotate(0deg);
    }
    100% {
        transform: translate(-50%, -50%) rotate(360deg);
    }
`;

const AnimatedBorderFrame = styled.div`
  ${({ theme }) => css`
    position: relative;
    width: 100%;
    padding: 2px;
    border-radius: ${theme.border_radius.lg};
    background: ${theme.colors.border};
    overflow: hidden;

    &::before {
      content: "";
      position: absolute;
      top: 50%;
      left: 50%;
      width: 220%;
      aspect-ratio: 1 / 1;
      background: conic-gradient(
        from 0deg,
        transparent 0deg,
        transparent 250deg,
        ${theme.colors.primary} 300deg,
        #3b82f6 335deg,
        transparent 360deg
      );
      animation: ${borderSpin} 6s linear infinite;
      z-index: 0;
      pointer-events: none;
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

const BubbleSandboxContainer = styled.div`
  ${({ theme }) => css`
    position: relative;
    z-index: 1;
    width: 100%;
    border-radius: calc(${theme.border_radius.lg} - 2px);
    background: ${theme.colors.bgSecondary};
    min-height: 460px;
    max-height: 650px;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 28px;
    letter-spacing: normal;

    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-thumb {
      background: ${theme.colors.borderHover};
      border-radius: ${theme.border_radius.full};
    }

    @media (max-width: 768px) {
      padding: 20px 14px;
      max-height: none;
    }
  `}
`;

const BubblesGrid = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: repeat(
    auto-fill,
    minmax(clamp(175px, 16vw, 240px), 1fr)
  );
  gap: clamp(16px, 2vw, 28px);
  align-items: center;
  justify-items: center;
`;

const BubbleMotionItem = styled(motion.div)`
  width: 100%;
  max-width: 245px;
  display: flex;
  justify-content: center;
`;

const BubbleCircle = styled(motion.div)<{ $primaryColor: string }>`
  ${({ theme, $primaryColor }) => css`
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 50%;
    background: linear-gradient(
      145deg,
      ${$primaryColor} 0%,
      ${$primaryColor}E6 100%
    );
    border: 2px solid rgba(255, 255, 255, 0.25);
    box-shadow:
      inset 0 2px 12px rgba(255, 255, 255, 0.24),
      0 10px 22px -6px rgba(0, 0, 0, 0.35);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 16px;
    text-align: center;
    position: relative;
    cursor: pointer;
    user-select: none;
    letter-spacing: normal;
    transition:
      border-color ${theme.transitions.fast},
      box-shadow ${theme.transitions.fast};

    &:hover {
      border-color: #ffffff;
      box-shadow:
        inset 0 2px 14px rgba(255, 255, 255, 0.32),
        0 16px 30px -8px ${`${$primaryColor}80`};
    }

    @media (max-width: 480px) {
      padding: 14px;
    }
  `}
`;

const LogoWrapper = styled.div`
  margin-bottom: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const SiteLogoImg = styled.img`
  height: 25px;
  max-width: 104px;
  object-fit: contain;
  padding: 2px 7px;
  border-radius: 6px;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);

  @media (max-width: 480px) {
    height: 21px;
    max-width: 88px;
  }
`;

const FallbackLogo = styled.span`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.3);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
`;

const CategoryInnerBadge = styled.span<{ $bg: string }>`
  ${({ theme, $bg }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    max-width: 88%;
    padding: 3px 11px;
    margin-bottom: 7px;
    border-radius: ${theme.border_radius.full};
    background: ${$bg};
    border: 1px solid rgba(255, 255, 255, 0.28);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: normal;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);
  `}
`;

const ClientName = styled.span`
  ${({ theme }) => css`
    width: 90%;
    font-size: clamp(13.5px, 1.25vw, 15.5px);
    font-weight: ${theme.font_weight.semibold};
    letter-spacing: normal;
    color: #ffffff;
    line-height: 1.22;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.48);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  `}
`;

const HostnameLabel = styled.span`
  ${({ theme }) => css`
    max-width: 86%;
    margin-top: 7px;
    padding: 3px 9px;
    border-radius: ${theme.border_radius.xs};
    background: rgba(0, 0, 0, 0.38);
    border: 1px solid rgba(255, 255, 255, 0.18);
    font-size: 11.5px;
    font-weight: 500;
    letter-spacing: normal;
    color: rgba(255, 255, 255, 0.95);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

const DateCaption = styled.span`
  margin-top: 6px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: normal;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  font-variant-numeric: tabular-nums;
`;
