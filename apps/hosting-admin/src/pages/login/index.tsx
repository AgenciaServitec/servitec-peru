import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";
import { useAuthentication } from "../../providers";
import { AccessDataLogin } from "./AccessDataLogin.tsx";
import { VerificationCode } from "./VerificationCode.tsx";
import { VerificationMethod } from "./VerificationMethod.tsx";

const STEP_LABELS = [
  "Paso 1 de 3 · Verificación de identidad",
  "Paso 2 de 3 · Método de verificación",
  "Paso 3 de 3 · Código de seguridad",
];

export function Login() {
  const navigate = useNavigate();
  const { tempUser, authUser, verifyCode, loginLoading } = useAuthentication();
  const [currentStep, setCurrentStep] = useState(0);
  const [activeMethod, setActiveMethod] = useState<"phone" | "email">("phone");

  useEffect(() => {
    if (authUser) {
      navigate("/home");
    }
  }, [authUser, navigate]);

  const onNext = () => setCurrentStep((prev) => Math.min(prev + 1, 2));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 0));

  const handleVerifyCode = async (
    code: string,
    method: "phone" | "email",
    token?: string
  ) => {
    await verifyCode(code, method, token);
    navigate("/home");
  };

  return (
    <CenteredLoginLayout>
      <AmbientBackground aria-hidden="true">
        <SubtleGrid />
        <AmbientOrb $variant="amber" />
        <AmbientOrb $variant="cobalt" />
      </AmbientBackground>

      <FormContainer
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        <LogoWrapper>
          <LogoImage src="/logo-servitec.png" alt="Servitec Logo" />
        </LogoWrapper>

        <StepsContent className="step-content-container">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {currentStep === 0 && (
                <AccessDataLogin onNext={onNext} loading={loginLoading} />
              )}
              {currentStep === 1 && (
                <VerificationMethod
                  onNext={onNext}
                  onBack={prevStep}
                  onChangeMethod={setActiveMethod}
                />
              )}
              {currentStep === 2 && (
                <VerificationCode
                  onBack={prevStep}
                  onFinish={handleVerifyCode}
                  verificationMethod={activeMethod}
                  dni={tempUser?.document?.number || ""}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </StepsContent>

        <StepIndicatorSection>
          <ProgressBarContainer>
            <ProgressFillBar $step={currentStep} />
          </ProgressBarContainer>
          <ProgressTextLabel>{STEP_LABELS[currentStep]}</ProgressTextLabel>
        </StepIndicatorSection>

        <LoginLink>
          ¿No tienes una cuenta de acceso?{" "}
          <Link to="/register">Registrarme</Link>
        </LoginLink>
      </FormContainer>
    </CenteredLoginLayout>
  );
}

const floatAmber = keyframes`
  0%, 100% {
    transform: translate3d(0, 0, 0) scale(1);
  }
  50% {
    transform: translate3d(35px, -25px, 0) scale(1.08);
  }
`;

const floatCobalt = keyframes`
  0%, 100% {
    transform: translate3d(0, 0, 0) scale(1);
  }
  50% {
    transform: translate3d(-30px, 30px, 0) scale(1.06);
  }
`;

const CenteredLoginLayout = styled.div`
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 100vw;
  min-height: 100vh;
  background: #09090b;
  padding: 2em;
  box-sizing: border-box;
`;

const AmbientBackground = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
`;

const SubtleGrid = styled.div`
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(
    ellipse 65% 60% at 50% 50%,
    #000 35%,
    transparent 100%
  );
  -webkit-mask-image: radial-gradient(
    ellipse 65% 60% at 50% 50%,
    #000 35%,
    transparent 100%
  );
`;

const AmbientOrb = styled.div<{ $variant: "amber" | "cobalt" }>`
  position: absolute;
  border-radius: 50%;
  filter: blur(95px);
  will-change: transform;

  ${({ $variant }) =>
    $variant === "amber"
      ? css`
          width: 380px;
          height: 380px;
          top: 12%;
          left: 22%;
          background: rgba(245, 158, 11, 0.14);
          animation: ${floatAmber} 14s ease-in-out infinite;
        `
      : css`
          width: 420px;
          height: 420px;
          bottom: 10%;
          right: 20%;
          background: rgba(37, 99, 235, 0.13);
          animation: ${floatCobalt} 17s ease-in-out infinite;
        `}

  @media (max-width: 640px) {
    width: 240px;
    height: 240px;
    filter: blur(75px);
  }
`;

const FormContainer = styled(motion.div)`
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 390px;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const LogoWrapper = styled.div`
  margin-bottom: 2em;
  display: flex;
  justify-content: center;
  align-items: center;
`;

const LogoImage = styled.img`
  max-height: 38px;
  width: auto;
  object-fit: contain;
`;

const StepsContent = styled.div`
  width: 100%;
  margin-bottom: 1.5em;

  .security-info-box,
  div[style*="border: 1px dashed"],
  div[style*="border-style: dashed"] {
    border: 1px solid rgba(245, 158, 11, 0.24) !important;
    background: rgba(24, 24, 27, 0.85) !important;
    border-radius: 8px !important;
    transition: all 0.25s ease;
  }
`;

const StepIndicatorSection = styled.div`
  width: 100%;
  margin-bottom: 1.8em;
  display: flex;
  flex-direction: column;
  gap: 0.65em;
`;

const ProgressBarContainer = styled.div`
  width: 100%;
  height: 4px;
  background: #1f1f23;
  border-radius: 999px;
  overflow: hidden;
`;

const ProgressFillBar = styled.div<{ $step: number }>`
  height: 100%;
  background: linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%);
  border-radius: 999px;
  width: ${({ $step }) => (($step + 1) / 3) * 100}%;
  transition: width 0.45s cubic-bezier(0.4, 0, 0.2, 1);
`;

const ProgressTextLabel = styled.p`
  font-size: 0.78em;
  color: #a1a1aa;
  margin: 0;
  text-align: center;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
`;

const LoginLink = styled.div`
  text-align: center;
  margin-top: 0.4em;
  color: #a1a1aa;
  font-size: 0.9em;

  a {
    color: #fbbf24;
    text-decoration: none;
    font-weight: 600;
    margin-left: 0.35em;
    transition: color 0.2s ease;

    &:hover {
      color: #fde68a;
      text-decoration: underline;
    }
  }
`;
