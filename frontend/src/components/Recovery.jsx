/* eslint-disable no-unused-vars */
import styled from "styled-components";
import { useValidations } from "../hooks/useValidations";
import { useForm } from "../hooks/useForm";
import { BaseInput } from "./BaseInput";
import { useState } from "react";
import { EnterCode } from "./EnterCode";
import { BaseButton } from "./BaseButton";

export const Recovery = () => {
  const { formRefs, validateForm } = useValidations();
  const [passwordMismatchError, setPasswordMismatchError] = useState(false);

  const initialRecoveryForm = {
    email: "",
    verifyCode: "",
    password: "",
    rePassword: "",
  };

  const {
    form,
    errors,
    handleChange,
    handleBlur,
    handleChangePassword,
    handleVerifyCode,
    handleRequestCode,
  } = useForm(initialRecoveryForm, validateForm);

  const [step, setStep] = useState("email"); // 'email' o 'code' o 'reset'
  const [email, setEmail] = useState("");

  const handleEmailSubmitted = async (e) => {
    e.preventDefault();

    const success = await handleRequestCode(e);
    if (success) {
      setEmail(form.email);
      setStep("code");
    }
  };

  const handleCodeVerified = async (e) => {
    const email = form.email;
    const code = form.verifyCode;

    const success = await handleVerifyCode(e, { email, code });

    if (success) {
      setEmail(email);
      setStep("reset");
    }
  };

  return (
    <RecoverySection>
      <div className="recoverysection">
        {step === "email" && (
          <div className="recoverysection-form">
            <div>
              <h2>Ingresa tu correo electrónico</h2>
              <p>
                Ingresa el correo electrónico con el que te registraste y te
                enviaremos el PIN de recuperación de 6 dígitos, no olvides
                revisar la carpeta spam o correo no deseado.
              </p>
            </div>
            <BaseInput
              required
              width={"70%"}
              inputRef={formRefs.email}
              id="email"
              name="email"
              placeholder={"Correo electrónico"}
              classs={"inputs normal"}
              type="email"
              onChange={handleChange}
              onBlur={handleBlur}
              value={form.email}
              error={errors?.email}
            />
            <BaseButton
              handleClick={handleEmailSubmitted}
              classs={"button secondary"}
              textLabel={true}
              colorbtn={"var(--bg-secondary)"}
              colorbtntextsecondary={"#111317"}
              colorbtnhoversecondary={"#F5B800"}
              hovercolorbtntextsecondary={"#111317"}
              label="Enviar"
            />
          </div>
        )}

        {step === "code" && (
          <div className="recoverysection-form recovery-code">
            <div className="recovery-code-icon" aria-hidden="true">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
            <div className="recovery-code-banner" role="status">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <span>Código enviado a tu correo</span>
            </div>
            <div>
              <h2>Revisa tu correo</h2>
              <p>
                Enviamos un código de 6 dígitos a{" "}
                <strong className="recovery-code-email">
                  {email || form.email}
                </strong>
                . Ingrésalo a continuación para continuar. El código es válido
                por 15 minutos.
              </p>
            </div>
            <div className="recovery-otp">
              <BaseInput
                formRefs={formRefs.verifyCode}
                classs={"inputs normal"}
                placeholder="000000"
                onChange={handleChange}
                onBlur={handleBlur}
                value={form.verifyCode}
                id="verifyCode"
                name="verifyCode"
                error={errors?.verifyCode}
              />
            </div>
            <BaseButton
              handleClick={handleCodeVerified}
              classs={"button secondary"}
              textLabel={true}
              colorbtn={"var(--bg-secondary)"}
              colorbtntextsecondary={"#111317"}
              colorbtnhoversecondary={"#F5B800"}
              hovercolorbtntextsecondary={"#111317"}
              label="Verificar código"
            />
            <p className="recovery-code-help">
              ¿No lo recibiste? Revisa tu carpeta de spam o correo no deseado.
            </p>
            <button
              type="button"
              className="recovery-back-link"
              onClick={() => setStep("email")}>
              ← Volver al correo
            </button>
          </div>
        )}

        {step === "reset" && (
          <div className="recoverysection-form">
            <h2>Ingresa tu nueva contraseña</h2>
            <p>
              Recuerda que la contraseña debe tener al menos 6 caracteres con
              letras, números y símbolos.
            </p>
            <BaseInput
              formRefs={formRefs.password}
              classs={"inputs normal"}
              placeholder="Contraseña"
              onChange={handleChange}
              onBlur={handleBlur}
              value={form.password}
              id="password"
              name="password"
              isPassword
              error={errors?.password}
            />
            <BaseInput
              formRefs={formRefs.rePassword}
              classs={"inputs normal"}
              placeholder="Repite la contraseña"
              onChange={handleChange}
              onBlur={handleBlur}
              value={form.rePassword}
              id="rePassword"
              name="rePassword"
              isPassword
              error={errors?.rePassword}
            />
            {passwordMismatchError && (
              <span style={{ color: "#FF8A8A", fontSize: "0.9rem" }}>
                Las contraseñas no coinciden.
              </span>
            )}
            <BaseButton
              handleClick={(e) => {
                e.preventDefault();
                if (form.password !== form.rePassword) {
                  setPasswordMismatchError(true);
                } else {
                  setPasswordMismatchError(false);
                  handleChangePassword(e);
                }
              }}
              classs={"button secondary"}
              textLabel={true}
              colorbtn={"var(--bg-secondary)"}
              colorbtntextsecondary={"#111317"}
              colorbtnhoversecondary={"#F5B800"}
              hovercolorbtntextsecondary={"#111317"}
              label="Restablecer contraseña"
            />
          </div>
        )}
      </div>
    </RecoverySection>
  );
};

const RecoverySection = styled.section`
  display: grid;
  width: 100%;
  height: fit-content;
  justify-content: center;
  align-items: center;
  text-align: center;
  gap: 25px;
  @media (max-width: 860px) {
  }
  .recoverysection {
    width: 100%;
    height: 100%;
    display: grid;
    gap: 25px;
    color: #ededef;

    h2 {
      color: #ffffff;
      margin: 0 0 8px;
    }

    p {
      color: #9ca3af;
      line-height: 1.55;
      margin: 0;
    }

    &-form {
      width: 100%;
      display: grid;
      gap: 20px;
    }

    .inputs.normal input {
      background: #121418;
      border: 1px solid #2e333d;
      color: #ffffff;

      &::placeholder {
        color: #71717a;
      }

      &:focus {
        border-color: #ffc107;
        box-shadow: 0 0 0 3px rgba(255, 193, 7, 0.22);
      }
    }

    .inputs.normal label {
      color: #c7c7cf;
    }

    .error-message {
      color: #ff8a8a;
      font-size: 13px;
      text-align: left;
      margin: 4px 0 0;
    }

    .button.secondary a {
      background: #ffc107;
      color: #111317;
      font-weight: 700;

      &:hover {
        background: #f5b800;
        color: #111317;
      }
    }

    .recovery-code {
      justify-items: center;

      &-icon {
        display: grid;
        place-items: center;
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: rgba(255, 193, 7, 0.12);
        border: 1px solid rgba(255, 193, 7, 0.45);
        color: #ffc107;
      }

      &-banner {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 7px 14px;
        border-radius: 999px;
        background: rgba(123, 216, 138, 0.12);
        border: 1px solid rgba(123, 216, 138, 0.35);
        color: #7bd88a;
        font-size: 13px;
        font-weight: 600;
      }

      &-email {
        color: #ffffff;
        overflow-wrap: anywhere;
      }

      &-help {
        font-size: 13px;
      }
    }

    .recovery-otp {
      width: min(300px, 100%);

      .inputs.normal input {
        text-align: center;
        font-size: 22px;
        font-weight: 700;
        letter-spacing: 0.35em;
        text-indent: 0.35em;
        padding: 12px 10px;
      }

      .error-message {
        text-align: center;
      }
    }

    .recovery-back-link {
      background: transparent;
      border: none;
      color: #9ca3af;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      padding: 0;

      &:hover {
        color: #ffc107;
      }
    }
  }
`;
