import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  IconAlertCircle,
  IconCamera,
  IconCameraOff,
  IconCheck,
  IconFaceId,
  IconScan,
  IconShieldCheck,
} from "@tabler/icons-react";
import * as faceapi from "face-api.js";
import styled, { css } from "styled-components";
import { Button, Spin, useNotification } from "../../components";
import { fetchUser, updateUser } from "../../firebase/collections";
import { useFaceApiModels, useVideoStream } from "../../hooks";
import { useAuthentication } from "../../providers";

interface Status {
  message: string;
  type: "info" | "success" | "error" | "warning";
}

interface ProfileFaceBiometricsProps {
  isActive?: boolean;
}

export const ProfileFaceBiometrics: React.FC<ProfileFaceBiometricsProps> = ({
  isActive = true,
}) => {
  const { authUser } = useAuthentication();
  const { notification } = useNotification();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<Status>({
    message: "Ubica tu rostro dentro del óvalo y presiona capturar.",
    type: "info",
  });
  const [videoLoading, setVideoLoading] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [registeredDone, setRegisteredDone] = useState(false);

  const updateStatus = useCallback(
    (message: string, type: Status["type"] = "info") =>
      setStatus({ message, type }),
    []
  );

  const { loading: modelsLoading } = useFaceApiModels();
  const { stream, startVideo, stopVideo } = useVideoStream(
    videoRef,
    updateStatus
  );

  const startCamera = useCallback(async () => {
    setVideoLoading(true);
    await startVideo();
    setVideoLoading(false);
  }, [startVideo]);

  useEffect(() => {
    if (isActive && authUser?.id) {
      startCamera();
    } else {
      stopVideo();
    }

    return () => {
      stopVideo();
    };
  }, [isActive, authUser?.id]);

  const saveDescriptorToFirestore = async (descriptorArray: number[]) => {
    try {
      const userId = authUser?.id;
      if (!userId) throw new Error("Usuario no autenticado");

      const userData = await fetchUser(userId);
      if (!userData) {
        updateStatus("Usuario no encontrado en la base de datos.", "error");
        return;
      }

      await updateUser(userId, { faceDescriptor: descriptorArray });
      setRegisteredDone(true);
      updateStatus("Registro facial guardado con éxito.", "success");
      notification({
        type: "success",
        title: "¡Rostro actualizado!",
        description:
          "Tu biometría facial quedó vinculada para marcar asistencia.",
      });
    } catch (err) {
      updateStatus("Error al guardar el descriptor facial.", "error");
      notification({
        type: "error",
        title: "Error al guardar",
        description: "No se pudo actualizar tu registro facial.",
      });
      console.error(err);
    }
  };

  const captureFace = async () => {
    if (isCapturing) return;

    if (!videoRef.current || !stream) {
      updateStatus(
        "Enciende la cámara antes de capturar tu rostro.",
        "warning"
      );
      return;
    }

    try {
      setIsCapturing(true);
      updateStatus("Analizando rasgos faciales...", "info");

      const detection = await faceapi
        .detectSingleFace(
          videoRef.current,
          new faceapi.TinyFaceDetectorOptions()
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        updateStatus(
          "No se detectó ningún rostro. Mira de frente con buena iluminación.",
          "error"
        );
        return;
      }

      const descriptorArray = Array.from(detection.descriptor);
      await saveDescriptorToFirestore(descriptorArray);
    } catch (err) {
      updateStatus("Error durante la captura facial.", "error");
      console.error(err);
    } finally {
      setIsCapturing(false);
    }
  };

  const hasExistingFace =
    registeredDone ||
    (Array.isArray(authUser?.faceDescriptor) &&
      authUser.faceDescriptor.length > 0);

  return (
    <Container>
      <TopStatusBar>
        <BiometricStatePill $registered={hasExistingFace}>
          <IconShieldCheck size={15} stroke={2} />
          <span>
            {hasExistingFace
              ? "Biometría facial activa · Puedes actualizarla cuando quieras"
              : "Aún no tienes un rostro registrado"}
          </span>
        </BiometricStatePill>

        <StatusFeedbackPill $type={status.type}>
          {status.type === "success" ? (
            <IconCheck size={15} stroke={2.1} />
          ) : (
            <IconAlertCircle size={15} stroke={2} />
          )}
          <span>
            {modelsLoading ? "Cargando modelos faciales..." : status.message}
          </span>
        </StatusFeedbackPill>
      </TopStatusBar>

      <ContentGrid>
        {/* Columna izquierda: Visor y controles inmediatos */}
        <CameraBox>
          <SectionHeader>
            <IconFaceId size={18} stroke={2} />
            <span>Cámara de captura facial</span>
          </SectionHeader>

          <VideoStage>
            <video ref={videoRef} autoPlay muted playsInline />

            <FaceGuideOverlay>
              <div className="oval-frame" />
            </FaceGuideOverlay>

            {!stream && !videoLoading && (
              <CameraOffPlaceholder>
                <IconCameraOff size={34} stroke={1.5} />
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

          <CaptureButton
            type="button"
            disabled={modelsLoading || !stream || isCapturing}
            onClick={captureFace}
          >
            <IconFaceId size={21} stroke={2.1} />
            <span>
              {isCapturing
                ? "Procesando rostro..."
                : hasExistingFace
                  ? "Actualizar mi rostro"
                  : "Registrar mi rostro"}
            </span>
          </CaptureButton>
        </CameraBox>

        {/* Columna derecha: Recomendaciones */}
        <TipsBox>
          <SectionHeader>
            <IconScan size={18} stroke={2} />
            <span>Recomendaciones para una captura precisa</span>
          </SectionHeader>

          <TipsList>
            <li>
              <span className="step-num">1</span>
              <div>
                <strong>Iluminación frontal uniforme</strong>
                <p>
                  Evita tener ventanas o luces intensas detrás de ti para que el
                  sistema reconozca tus facciones sin sombras.
                </p>
              </div>
            </li>

            <li>
              <span className="step-num">2</span>
              <div>
                <strong>Rostro centrado y despejado</strong>
                <p>
                  Encuadra tu rostro dentro del óvalo punteado sin lentes
                  oscuros, gorras ni mascarilla.
                </p>
              </div>
            </li>

            <li>
              <span className="step-num">3</span>
              <div>
                <strong>Mira directamente a la lente</strong>
                <p>
                  Mantén una expresión natural durante 1 segundo mientras se
                  guarda tu descriptor biométrico.
                </p>
              </div>
            </li>
          </TipsList>
        </TipsBox>
      </ContentGrid>
    </Container>
  );
};

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  letter-spacing: normal;
`;

const TopStatusBar = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const BiometricStatePill = styled.span<{ $registered: boolean }>`
  ${({ theme, $registered }) => css`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    max-width: 100%;
    padding: 6px 12px;
    border-radius: ${theme.border_radius.md};
    background: ${$registered
      ? "rgba(16, 185, 129, 0.16)"
      : "rgba(245, 158, 11, 0.16)"};
    border: 1px solid
      ${$registered ? "rgba(16, 185, 129, 0.4)" : "rgba(245, 158, 11, 0.4)"};
    color: ${$registered ? theme.colors.success : theme.colors.warning};
    font-size: 13px;
    font-weight: ${theme.font_weight.semibold};
    line-height: 1.35;

    svg {
      flex-shrink: 0;
    }
  `}
`;

const StatusFeedbackPill = styled.span<{ $type: Status["type"] }>`
  ${({ theme, $type }) => {
    const color =
      $type === "success"
        ? theme.colors.success
        : $type === "error"
          ? theme.colors.error
          : $type === "warning"
            ? theme.colors.warning
            : theme.colors.fontSecondary;

    return css`
      display: inline-flex;
      align-items: center;
      gap: 7px;
      max-width: 100%;
      padding: 6px 12px;
      border-radius: ${theme.border_radius.md};
      background: ${theme.colors.bgTertiary};
      border: 1px solid ${theme.colors.border};
      color: ${color};
      font-size: 13px;
      font-weight: ${theme.font_weight.medium};
      line-height: 1.35;

      svg {
        flex-shrink: 0;
      }
    `;
  }}
`;

const ContentGrid = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;

  @media (max-width: 992px) {
    grid-template-columns: 1fr;
  }
`;

const SectionHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14.5px;
    font-weight: ${theme.font_weight.semibold};
    color: ${theme.colors.fontPrimary};

    svg {
      color: ${theme.colors.primary};
      flex-shrink: 0;
    }
  `}
`;

const CameraBox = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;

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
    max-height: 390px;
    border-radius: ${theme.border_radius.md};
    overflow: hidden;
    background: ${theme.colors.bgSecondary};
    border: 2px solid ${theme.colors.primary};

    @media (max-width: 992px) {
      aspect-ratio: 4 / 3;
      max-height: 420px;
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
    border: 2px dashed rgba(255, 255, 255, 0.55);
  }
`;

const CameraOffPlaceholder = styled.div`
  ${({ theme }) => css`
    position: absolute;
    inset: 0;
    background: ${theme.colors.bgSecondary};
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
  gap: 10px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const CaptureButton = styled.button`
  ${({ theme }) => css`
    width: 100%;
    height: 52px;
    padding: 0 22px;
    border: none;
    border-radius: ${theme.border_radius.md};
    background: ${theme.colors.primary};
    color: ${theme.mode === "dark" ? "#000000" : "#FFFFFF"};
    font-size: 15.5px;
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
      opacity: 0.45;
      cursor: not-allowed;
    }
  `}
`;

const TipsBox = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.lg};
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;

    @media (max-width: 480px) {
      padding: 14px;
    }
  `}
`;

const TipsList = styled.ul`
  ${({ theme }) => css`
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;

    li {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 14px;
      border-radius: ${theme.border_radius.md};
      background: ${theme.colors.bgSecondary};
      border: 1px solid ${theme.colors.border};

      .step-num {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: ${theme.colors.primary};
        color: ${theme.mode === "dark" ? "#000000" : "#FFFFFF"};
        font-size: 12px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-top: 1px;
      }

      strong {
        display: block;
        font-size: 13.5px;
        font-weight: ${theme.font_weight.semibold};
        color: ${theme.colors.fontPrimary};
      }

      p {
        margin: 3px 0 0;
        font-size: 12.5px;
        line-height: 1.45;
        color: ${theme.colors.fontSecondary};
      }
    }
  `}
`;
