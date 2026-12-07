import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconCamera,
  IconCameraOff,
  IconCheck,
  IconFaceId,
  IconLogin,
  IconLogout,
  IconMapPin,
  IconRefresh,
  IconSearch,
  IconUserCheck,
  IconX,
} from "@tabler/icons-react";
import * as faceapi from "face-api.js";
import styled, { css, keyframes } from "styled-components";
import { useFaceApiModels, useVideoStream } from "../../hooks";
import {
  Alert,
  Avatar,
  Button,
  Col,
  Form,
  Input,
  Row,
  Spin,
  Title,
  UserLocationMap,
} from "../ui";

interface AssistanceViewProps {
  dni: string;
  setDni: (dni: string) => void;
  user: {
    id: string;
    firstName: string;
    paternalSurname?: string;
    faceDescriptor: Float32Array;
    workPlace: string;
  } | null;
  buttons: { entry: boolean; outlet: boolean };
  feedback: { show: boolean; type: "entry" | "outlet" | "" };
  location: { lat: number; lng: number } | null;
  loadingLocation: boolean;
  locationError: string | null;
  refreshLocation: () => void;
  searchUser: () => void;
  resetUser: () => void;
  saveAssistance: (type: "entry" | "outlet") => void;
  goTo: (path: string) => void;
  setIsGeofenceValid: (valid: boolean) => void;
  isGeofenceValid: boolean;
}

const WORKPLACE_LABELS: Record<string, string> = {
  "kiwi-workshop": "Tienda Kiwi",
  "servitec-study": "Estudio Servitec",
};

export const AssistanceView: React.FC<AssistanceViewProps> = ({
  dni,
  setDni,
  user,
  feedback,
  location,
  loadingLocation,
  locationError,
  refreshLocation,
  searchUser,
  resetUser,
  saveAssistance,
  goTo,
  setIsGeofenceValid,
  isGeofenceValid,
}) => {
  const exists = Boolean(user);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [status, setStatus] = useState<{
    message: string;
    type: "info" | "success" | "error";
  }>({
    message: "Esperando verificación facial...",
    type: "info",
  });
  const [videoLoading, setVideoLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: "info" | "success" | "error";
  }>({
    show: false,
    message: "",
    type: "info",
  });

  const { loading: modelsLoading } = useFaceApiModels();
  const { stream, startVideo, stopVideo } = useVideoStream(
    videoRef,
    (msg, type) =>
      setStatus({
        message: msg,
        type: (type as "info" | "success" | "error") || "info",
      })
  );

  const startCamera = useCallback(async () => {
    setVideoLoading(true);
    await startVideo();
    setVideoLoading(false);
  }, [startVideo]);

  useEffect(() => {
    if (exists) {
      startCamera();
    } else {
      stopVideo();
    }

    return () => {
      stopVideo();
    };
  }, [exists]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback(
    (
      message: string,
      type: "info" | "success" | "error" = "info",
      duration = 2400
    ) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ show: true, message, type });
      toastTimerRef.current = setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, duration);
    },
    []
  );

  const captureFace = async (): Promise<Float32Array | null> => {
    setStatus({ message: "Analizando rostro...", type: "info" });
    try {
      if (!videoRef.current) return null;

      const detection = await faceapi
        .detectSingleFace(
          videoRef.current,
          new faceapi.TinyFaceDetectorOptions()
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        setStatus({
          message: "No se detectó ningún rostro. Acércate a la cámara.",
          type: "error",
        });
        return null;
      }

      return detection.descriptor;
    } catch (err) {
      console.error(err);
      setStatus({
        message: "Error durante la captura facial.",
        type: "error",
      });
      return null;
    }
  };

  const calculateEuclideanDistance = (
    desc1: Float32Array,
    desc2: Float32Array
  ): number => {
    return Math.sqrt(
      desc1.reduce((sum, val, i) => sum + (val - desc2[i]) ** 2, 0)
    );
  };

  const handleSaveAssistance = async (type: "entry" | "outlet") => {
    if (isVerifying) return;

    if (!isGeofenceValid) {
      showToast("Estás fuera del rango permitido de tu sede.", "error");
      return;
    }

    if (!stream) {
      showToast("Enciende la cámara antes de marcar.", "error");
      return;
    }

    if (!user?.faceDescriptor) {
      showToast("El usuario no tiene rostro registrado.", "error");
      return;
    }

    try {
      setIsVerifying(true);
      showToast("Verificando identidad...", "info", 1500);

      const currentDescriptor = await captureFace();
      if (!currentDescriptor) {
        showToast("No se detectó rostro, intenta de nuevo.", "error");
        return;
      }

      const distance = calculateEuclideanDistance(
        currentDescriptor,
        new Float32Array(user.faceDescriptor)
      );

      if (distance < 0.6) {
        setStatus({
          message: "Identidad verificada correctamente.",
          type: "success",
        });
        showToast("Rostro verificado correctamente.", "success");
        saveAssistance(type);
      } else {
        setStatus({
          message: "El rostro no coincide con el usuario.",
          type: "error",
        });
        showToast("Rostro no coincide. Intenta nuevamente.", "error");
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const fullName =
    `${user?.firstName || ""} ${user?.paternalSurname || ""}`.trim() ||
    "Colaborador";

  return (
    <PageWrapper>
      <HeaderBar>
        <TitleGroup>
          <ResponsivePageTitle level={2}>
            Registro de asistencia
          </ResponsivePageTitle>
          <SubtitleText>
            Validación biométrica facial y ubicación en tiempo real
          </SubtitleText>
        </TitleGroup>

        <HeaderAction>
          <Button
            size="large"
            icon={<IconArrowLeft size={17} stroke={1.85} />}
            onClick={() => goTo("/assistances")}
          >
            Ver mis asistencias
          </Button>
        </HeaderAction>
      </HeaderBar>

      {!exists ? (
        <LookupSection>
          <LookupCard>
            <LookupHeader>
              <h3>Identificación del personal</h3>
              <p>Ingresa tu número de DNI para iniciar el marcaje</p>
            </LookupHeader>

            <Form
              onSubmit={(e: React.FormEvent) => {
                e.preventDefault();
                searchUser();
              }}
            >
              <Row gutter={[12, 14]}>
                <Col span={24}>
                  <Input
                    label="Número de DNI"
                    value={dni}
                    onChange={(e: any) =>
                      setDni(e.target.value.replace(/\D/g, ""))
                    }
                    maxLength={8}
                    inputMode="numeric"
                    size="large"
                  />
                </Col>

                <Col xs={24} sm={12}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    onClick={searchUser}
                    disabled={dni.length < 8}
                    icon={<IconSearch size={17} stroke={2} />}
                    block
                    size="large"
                  >
                    Buscar colaborador
                  </Button>
                </Col>

                <Col xs={24} sm={12}>
                  <Button
                    onClick={resetUser}
                    icon={<IconX size={16} stroke={1.85} />}
                    block
                    size="large"
                  >
                    Limpiar
                  </Button>
                </Col>
              </Row>
            </Form>
          </LookupCard>
        </LookupSection>
      ) : (
        <WorkspaceStack>
          <UserBannerCard>
            <UserProfileGroup>
              <Avatar
                size={52}
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                  fullName
                )}&background=2563EB&color=fff`}
              />
              <UserDetails>
                <UserTitleRow>
                  <strong>{fullName}</strong>
                  <WorkPlacePill>
                    {WORKPLACE_LABELS[user?.workPlace || ""] ||
                      user?.workPlace ||
                      "Estudio Servitec"}
                  </WorkPlacePill>
                </UserTitleRow>

                <StatusIndicatorsRow>
                  <GeofencePill $valid={isGeofenceValid}>
                    <IconMapPin size={14} stroke={2} />
                    <span>
                      {isGeofenceValid
                        ? "Dentro de zona permitida"
                        : "Fuera de zona permitida"}
                    </span>
                  </GeofencePill>

                  <FaceStatusPill $type={status.type}>
                    <IconFaceId size={14} stroke={2} />
                    <span>
                      {modelsLoading ? "Cargando modelos..." : status.message}
                    </span>
                  </FaceStatusPill>
                </StatusIndicatorsRow>
              </UserDetails>
            </UserProfileGroup>

            <ChangeUserAction>
              <Button
                icon={<IconX size={16} stroke={1.85} />}
                onClick={resetUser}
                size="large"
              >
                Cambiar usuario
              </Button>
            </ChangeUserAction>
          </UserBannerCard>

          <MainGrid>
            <CameraPanel>
              <SectionCardHeader>
                <IconFaceId size={18} stroke={2} />
                <span>Verificación facial</span>
              </SectionCardHeader>

              <VideoStage>
                <video ref={videoRef} autoPlay muted playsInline />

                <FaceGuideOverlay>
                  <div className="oval-frame" />
                </FaceGuideOverlay>

                {!stream && !videoLoading && (
                  <CameraOffPlaceholder>
                    <IconCameraOff size={36} stroke={1.5} />
                    <span>Cámara apagada</span>
                  </CameraOffPlaceholder>
                )}

                {videoLoading && (
                  <LoadingOverlay>
                    <Spin size="large" />
                    <span>Encendiendo cámara...</span>
                  </LoadingOverlay>
                )}
              </VideoStage>

              <CameraControlsRow>
                <Button
                  size="large"
                  block
                  icon={<IconCamera size={17} stroke={1.85} />}
                  onClick={startCamera}
                  disabled={Boolean(stream) || videoLoading}
                >
                  Encender cámara
                </Button>
                <Button
                  size="large"
                  block
                  icon={<IconCameraOff size={17} stroke={1.85} />}
                  onClick={stopVideo}
                  disabled={!stream}
                >
                  Apagar cámara
                </Button>
              </CameraControlsRow>

              <MarkActionsGrid>
                <MarkButton
                  type="button"
                  $variant="entry"
                  disabled={isVerifying || modelsLoading}
                  onClick={() => handleSaveAssistance("entry")}
                >
                  <IconLogin size={22} stroke={2.1} />
                  <span>Marcar Entrada</span>
                </MarkButton>

                <MarkButton
                  type="button"
                  $variant="outlet"
                  disabled={isVerifying || modelsLoading}
                  onClick={() => handleSaveAssistance("outlet")}
                >
                  <IconLogout size={22} stroke={2.1} />
                  <span>Marcar Salida</span>
                </MarkButton>
              </MarkActionsGrid>
            </CameraPanel>

            <MapPanel>
              <SectionCardHeader>
                <IconMapPin size={18} stroke={2} />
                <span>Ubicación actual y geocerca</span>
              </SectionCardHeader>
              <MapBody>
                <UserLocationMap
                  location={location}
                  user={user}
                  onValidateGeofence={setIsGeofenceValid}
                />
              </MapBody>
            </MapPanel>
          </MainGrid>
        </WorkspaceStack>
      )}

      {loadingLocation && (
        <InlineStatusBox>
          <Spin />
          <span>Actualizando coordenadas...</span>
        </InlineStatusBox>
      )}

      {locationError && (
        <Alert
          message="Error de ubicación"
          description={locationError}
          type="error"
          showIcon
          action={
            <Button
              size="small"
              icon={<IconRefresh size={14} stroke={1.85} />}
              onClick={refreshLocation}
            >
              Reintentar
            </Button>
          }
        />
      )}

      {feedback.show && feedback.type && (
        <FeedbackOverlay $type={feedback.type}>
          <FeedbackModalCard $type={feedback.type}>
            <div className="icon-circle">
              <IconUserCheck size={34} stroke={2.2} />
            </div>
            <h3>
              {feedback.type === "entry"
                ? "¡Entrada registrada!"
                : "¡Salida registrada!"}
            </h3>
            <p>Tu asistencia se guardó correctamente en el sistema.</p>
          </FeedbackModalCard>
        </FeedbackOverlay>
      )}

      {toast.show && (
        <ToastBanner $type={toast.type}>
          {toast.type === "success" ? (
            <IconCheck size={18} stroke={2.2} />
          ) : (
            <IconAlertCircle size={18} stroke={2} />
          )}
          <span>{toast.message}</span>
        </ToastBanner>
      )}
    </PageWrapper>
  );
};

const popIn = keyframes`
  0% {
    transform: scale(0.88);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
`;

const PageWrapper = styled.div`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  max-width: 100%;
  flex: 1 1 auto;
  align-self: stretch;
  justify-self: stretch;
  letter-spacing: normal;
`;

const HeaderBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  width: 100%;
`;

const TitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const HeaderAction = styled.div`
  @media (max-width: 576px) {
    width: 100%;

    button {
      width: 100%;
    }
  }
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
    color: ${theme.colors.fontSecondary};
  `}
`;

const LookupSection = styled.div`
  display: flex;
  justify-content: center;
  padding: 28px 0;
  width: 100%;
`;

const LookupCard = styled.div`
  ${({ theme }) => css`
    width: 100%;
    max-width: 480px;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 28px;
    box-shadow: ${theme.shadows.md};
    display: flex;
    flex-direction: column;
    gap: 20px;

    @media (max-width: 480px) {
      padding: 20px;
    }
  `}
`;

const LookupHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: 4px;

    h3 {
      margin: 0;
      font-size: 17px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
    }

    p {
      margin: 0;
      font-size: 13px;
      color: ${theme.colors.fontSecondary};
    }
  `}
`;

const WorkspaceStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
`;

const UserBannerCard = styled.div`
  ${({ theme }) => css`
    width: 100%;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 14px 20px;
  `}
`;

const UserProfileGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1;

  .ant-avatar {
    flex-shrink: 0;
  }
`;

const UserDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

const UserTitleRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 10px;

    strong {
      font-size: 17px;
      font-weight: ${theme.font_weight.semibold};
      color: ${theme.colors.fontPrimary};
      line-height: 1.25;
      text-transform: capitalize;
    }
  `}
`;

const ChangeUserAction = styled.div`
  flex-shrink: 0;

  @media (max-width: 640px) {
    width: 100%;

    button {
      width: 100%;
    }
  }
`;

const WorkPlacePill = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    padding: 3px 11px;
    border-radius: ${theme.border_radius.full};
    background: #2563eb;
    color: #ffffff;
    font-size: 11.5px;
    font-weight: 700;
    white-space: nowrap;
  `}
`;

const StatusIndicatorsRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
`;

const GeofencePill = styled.span<{ $valid: boolean }>`
  ${({ theme, $valid }) => css`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 11px;
    border-radius: ${theme.border_radius.full};
    background: ${$valid
      ? "rgba(16, 185, 129, 0.15)"
      : "rgba(244, 63, 94, 0.15)"};
    border: 1px solid
      ${$valid ? "rgba(16, 185, 129, 0.35)" : "rgba(244, 63, 94, 0.35)"};
    color: ${$valid ? theme.colors.success : theme.colors.error};
    font-size: 12.5px;
    font-weight: ${theme.font_weight.medium};
    white-space: nowrap;

    svg {
      flex-shrink: 0;
    }
  `}
`;

const FaceStatusPill = styled.span<{ $type: "info" | "success" | "error" }>`
  ${({ theme, $type }) => {
    const color =
      $type === "success"
        ? theme.colors.success
        : $type === "error"
          ? theme.colors.error
          : theme.colors.fontSecondary;

    return css`
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 11px;
      border-radius: ${theme.border_radius.full};
      background: ${theme.colors.bgTertiary};
      border: 1px solid ${theme.colors.border};
      color: ${color};
      font-size: 12.5px;
      font-weight: ${theme.font_weight.medium};

      svg {
        flex-shrink: 0;
      }
    `;
  }}
`;

const MainGrid = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
  gap: 20px;
  align-items: stretch;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const SectionCardHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: ${theme.font_weight.semibold};
    color: ${theme.colors.fontPrimary};

    svg {
      color: ${theme.colors.primary};
      flex-shrink: 0;
    }
  `}
`;

const CameraPanel = styled.div`
  ${({ theme }) => css`
    width: 100%;
    min-width: 0;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;

    @media (max-width: 480px) {
      padding: 14px;
    }
  `}
`;

const VideoStage = styled.div`
  ${({ theme }) => css`
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 10;
    max-height: 400px;
    border-radius: ${theme.border_radius.md};
    overflow: hidden;
    background: ${theme.colors.bgTertiary};
    border: 2px solid ${theme.colors.primary};

    @media (max-width: 1024px) {
      aspect-ratio: 4 / 3;
      max-height: 440px;
    }

    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transform: scaleX(-1);
      display: block;
    }
  `}
`;

const FaceGuideOverlay = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;

  .oval-frame {
    width: 40%;
    height: 72%;
    border-radius: 50%;
    border: 2px dashed rgba(255, 255, 255, 0.5);
  }
`;

const CameraOffPlaceholder = styled.div`
  ${({ theme }) => css`
    position: absolute;
    inset: 0;
    background: ${theme.colors.bgTertiary};
    color: ${theme.colors.fontTertiary};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-size: 13px;
  `}
`;

const LoadingOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  color: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  z-index: 5;
`;

const CameraControlsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const MarkActionsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-top: auto;

  @media (max-width: 576px) {
    grid-template-columns: 1fr;
  }
`;

const MarkButton = styled.button<{ $variant: "entry" | "outlet" }>`
  ${({ theme, $variant }) => {
    const bg = $variant === "entry" ? "#10B981" : "#F43F5E";
    return css`
      width: 100%;
      height: 58px;
      padding: 0 24px;
      border: none;
      border-radius: ${theme.border_radius.md};
      background: ${bg};
      color: #ffffff;
      font-size: 16px;
      font-weight: 700;
      letter-spacing: normal;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      cursor: pointer;
      box-shadow: ${theme.shadows.md};
      transition:
        transform ${theme.transitions.fast},
        opacity ${theme.transitions.fast};

      svg {
        flex-shrink: 0;
      }

      &:hover:not(:disabled) {
        transform: translateY(-1px);
        opacity: 0.94;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `;
  }}
`;

const MapPanel = styled.div`
  ${({ theme }) => css`
    width: 100%;
    min-width: 0;
    background: ${theme.colors.bgSecondary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 480px;

    @media (max-width: 1024px) {
      min-height: 380px;
    }

    @media (max-width: 480px) {
      padding: 14px;
    }
  `}
`;

const MapBody = styled.div`
  ${({ theme }) => css`
    flex: 1;
    width: 100%;
    min-height: 340px;
    border-radius: ${theme.border_radius.md};
    overflow: hidden;
    border: 1px solid ${theme.colors.border};
  `}
`;

const InlineStatusBox = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 12px;
    font-size: 13px;
    color: ${theme.colors.fontSecondary};
  `}
`;

const ToastBanner = styled.div<{ $type: "info" | "success" | "error" }>`
  ${({ theme, $type }) => {
    const bg =
      $type === "success"
        ? "#10B981"
        : $type === "error"
          ? "#F43F5E"
          : "#2563EB";
    return css`
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 1200;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 12px 18px;
      border-radius: ${theme.border_radius.md};
      background: ${bg};
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      box-shadow: ${theme.shadows.lg};
      animation: ${popIn} 0.2s ease-out;
    `;
  }}
`;

const FeedbackOverlay = styled.div<{ $type: "entry" | "outlet" }>`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 1300;
`;

const FeedbackModalCard = styled.div<{ $type: "entry" | "outlet" }>`
  ${({ theme, $type }) => {
    const accent = $type === "entry" ? "#10B981" : "#3B82F6";
    return css`
      background: ${theme.colors.bgSecondary};
      border: 2px solid ${accent};
      border-radius: ${theme.border_radius.xl};
      padding: 32px 40px;
      text-align: center;
      max-width: 380px;
      width: 100%;
      box-shadow: ${theme.shadows.lg};
      animation: ${popIn} 0.25s ease-out;

      .icon-circle {
        width: 64px;
        height: 64px;
        margin: 0 auto 14px;
        border-radius: 50%;
        background: ${accent};
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      h3 {
        margin: 0 0 6px;
        font-size: 20px;
        font-weight: 700;
        color: ${theme.colors.fontPrimary};
      }

      p {
        margin: 0;
        font-size: 13.5px;
        color: ${theme.colors.fontSecondary};
      }
    `;
  }}
`;
