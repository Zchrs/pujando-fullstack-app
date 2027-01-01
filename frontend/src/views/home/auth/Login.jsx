/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import "@fortawesome/fontawesome-free/css/all.min.css";
import { initialForm, useForm } from "../../../hooks/useForm";
import { PhoneInput } from "../../../components/PhoneInput";
import { getImg } from "../../../../globalActions";
import googleIcon from "../../../assets/img/svg/google-icon.svg";
import appleIcon from "../../../assets/img/svg/apple-logo.svg";
import "./clientAuth.scss";

const TRUST_BADGES = [
  { icon: "fa-tower-broadcast", label: "Subastas en vivo" },
  { icon: "fa-shield-halved", label: "Seguro y confiable" },
  { icon: "fa-credit-card", label: "Pagos garantizados" },
];

const emptyRegister = { name: "", lastname: "", phone: "", email: "", password: "" };

export const Login = ({ initialTab = "login" }) => {
  const { pathname } = useLocation();
  const [activeTab, setActiveTab] = useState(
    pathname.endsWith("/register") ? "register" : initialTab
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem("rememberClientEmail")));
  const [regForm, setRegForm] = useState(emptyRegister);
  const [regLoading, setRegLoading] = useState(false);

  useEffect(() => {
    if (pathname.endsWith("/register")) setActiveTab("register");
    else if (pathname.endsWith("/login")) setActiveTab("login");
  }, [pathname]);

  const validationsLogin = (formValues) => {
    let errors = {};
    const regexEmail = /^(\w+[/./-]?){1,}@[a-z]+[/.]\w{2,}$/;
    const emailEl = document.getElementById("email");
    const passwordEl = document.getElementById("password");

    if (!formValues.email) {
      if (emailEl) emailEl.style.borderColor = "#F87171";
      errors.email = "El correo electrónico es obligatorio";
    } else if (!regexEmail.test(formValues.email.trim())) {
      errors.email = "Correo electrónico inválido";
    } else if (emailEl) {
      emailEl.style.borderColor = "";
    }

    if (!formValues.password) {
      if (passwordEl) passwordEl.style.borderColor = "#F87171";
      errors.password = "La contraseña es obligatoria";
    } else {
      if (passwordEl) passwordEl.style.borderColor = "";
      errors.password = false;
    }

    return errors;
  };

  const {
    form,
    errors,
    handleLogin,
    handleChange,
    handleBlur,
  } = useForm(
    {
      ...initialForm,
      email: localStorage.getItem("rememberClientEmail") || "",
    },
    validationsLogin
  );

  const onLoginSubmit = (e) => {
    if (rememberMe && form.email) {
      localStorage.setItem("rememberClientEmail", form.email.trim());
    } else {
      localStorage.removeItem("rememberClientEmail");
    }
    handleLogin(e);
  };

  function handleRegChange(e) {
    const { name, value } = e.target;
    setRegForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleRegSubmit(e) {
    e.preventDefault();
    if (regLoading) return;
    setRegLoading(true);
    try {
      const { data } = await axios.post(import.meta.env.VITE_APP_API_REGISTER_CLIENTS_URL, regForm);
      setRegForm(emptyRegister);
      await Swal.fire({
        title: "Registro completado",
        text: data?.emailSent === false
          ? (data?.emailError
              ? `No se pudo enviar el correo de verificación: ${data.emailError}`
              : "Tu cuenta fue creada, pero hubo un problema enviando el correo de verificación.")
          : "Revisa tu correo para verificar la cuenta antes de iniciar sesión.",
        icon: data?.emailSent === false ? "warning" : "success",
      });
      setActiveTab("login");
    } catch (error) {
      await Swal.fire({
        title: "No se pudo completar el registro",
        text: error.response?.data?.error || error.response?.data?.msg || "Revisa los datos e inténtalo de nuevo.",
        icon: "error",
      });
    } finally {
      setRegLoading(false);
    }
  }

  function handleSocialPlaceholder(providerName) {
    Swal.fire({
      title: `Acceso con ${providerName}`,
      text: "Esta opción estará disponible próximamente. Ingresa con tu correo y contraseña.",
      icon: "info",
      confirmButtonText: "Entendido",
    });
  }

  return (
    <main className="client-auth">
      <div className="client-auth-container">
        <section className="client-auth-showcase" aria-label="Presentación de Pujando.co">
          <div className="client-auth-copy">

            <h1>
               Acceso <span>cliente</span>
            </h1>
            <p>Administra, gestiona y haz crecer nuestra comunidad.
            </p>
              <Link to={"/"}> Volver al Inicio</Link>
          </div>

          <div className="client-auth-gavel">
            <img src={getImg("png", "martillo", "png")} alt="Mazo de subastas de Pujando.co" />
          </div>

          <div className="client-auth-badges">
            {TRUST_BADGES.map((badge) => (
              <div className="client-auth-badge" key={badge.label}>
                <i className={`fa-solid ${badge.icon}`} aria-hidden="true" />
                <span>{badge.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="client-auth-card" aria-label="Autenticación de usuario">
          <div className="client-auth-card-head">

            <h2>{activeTab === "login" ? "Iniciar Sesión" : "Crear Cuenta"}</h2>
            <p>
              {activeTab === "login"
                ? "Ingresa tus credenciales para acceder a tu cuenta"
                : "Completa tus datos para participar en nuestras subastas"}
            </p>
          </div>

          <div className="client-auth-tabs" role="tablist" aria-label="Modo de acceso">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "login"}
              className={`client-auth-tab${activeTab === "login" ? " active" : ""}`}
              onClick={() => setActiveTab("login")}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "register"}
              className={`client-auth-tab${activeTab === "register" ? " active" : ""}`}
              onClick={() => setActiveTab("register")}
            >
              Registrarme
            </button>
          </div>

          {activeTab === "login" ? (
            <>
              <form className="client-auth-form" onSubmit={onLoginSubmit}>
                <div className="client-auth-field">
                  <label htmlFor="email">
                    <i className="fa-solid fa-user" aria-hidden="true" />
                    Usuario o correo electrónico
                  </label>
                  <div className="client-auth-input-wrap">
                    <i className="fa-solid fa-user" aria-hidden="true" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="Ingresa tu usuario o correo"
                      value={form.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                    />
                  </div>
                  {errors.email && <p className="client-auth-error">{errors.email}</p>}
                </div>

                <div className="client-auth-field">
                  <label htmlFor="password">
                    <i className="fa-solid fa-lock" aria-hidden="true" />
                    Contraseña
                  </label>
                  <div className="client-auth-input-wrap">
                    <i className="fa-solid fa-lock" aria-hidden="true" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      placeholder="Ingresa tu contraseña"
                      value={form.password}
                      onChange={handleChange}
                      onBlur={handleBlur}
                    />
                    <button
                      type="button"
                      className="client-auth-eye"
                      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      <i className={`fa-solid ${showPassword ? "fa-eye" : "fa-eye-slash"}`} aria-hidden="true" />
                    </button>
                  </div>
                  {errors.password && <p className="client-auth-error">{errors.password}</p>}
                </div>

                <div className="client-auth-options">
                  <label className="client-auth-remember">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Recordarme</span>
                  </label>
                  <Link to="/recovery-account" className="client-auth-forgot">
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>

                <button type="submit" className="client-auth-submit">
                  <span>Iniciar sesión</span>
                  <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </button>
              </form>

              <div className="client-auth-divider">
                <span>o ingresa con</span>
              </div>

              <div className="client-auth-social">
                <button
                  type="button"
                  className="client-auth-social-btn"
                  onClick={() => handleSocialPlaceholder("Google")}
                >
                  <img src={googleIcon} alt="" />
                  <span>Google</span>
                </button>
                <button
                  type="button"
                  className="client-auth-social-btn"
                  onClick={() => handleSocialPlaceholder("Apple")}
                >
                  <img src={appleIcon} alt="" />
                  <span>Apple</span>
                </button>
              </div>

              <div className="client-auth-foot">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <span>Acceso seguro y autorizado · ¿No tienes una cuenta?</span>
                <button type="button" onClick={() => setActiveTab("register")}>
                  Regístrate
                </button>
              </div>
            </>
          ) : (
            <>
              <form className="client-auth-form" onSubmit={handleRegSubmit}>
                <div className="client-auth-reg-grid">
                  <div className="client-auth-field">
                    <label htmlFor="reg-name">
                      <i className="fa-solid fa-user" aria-hidden="true" />
                      Nombre
                    </label>
                    <div className="client-auth-input-wrap">
                      <i className="fa-solid fa-user" aria-hidden="true" />
                      <input
                        id="reg-name"
                        name="name"
                        type="text"
                        autoComplete="given-name"
                        required
                        placeholder="Tu nombre"
                        value={regForm.name}
                        onChange={handleRegChange}
                      />
                    </div>
                  </div>
                  <div className="client-auth-field">
                    <label htmlFor="reg-lastname">
                      <i className="fa-solid fa-user" aria-hidden="true" />
                      Apellido
                    </label>
                    <div className="client-auth-input-wrap">
                      <i className="fa-solid fa-user" aria-hidden="true" />
                      <input
                        id="reg-lastname"
                        name="lastname"
                        type="text"
                        autoComplete="family-name"
                        required
                        placeholder="Tu apellido"
                        value={regForm.lastname}
                        onChange={handleRegChange}
                      />
                    </div>
                  </div>
                </div>

                <div className="client-auth-field">
                  <label htmlFor="reg-phone">
                    <i className="fa-solid fa-phone" aria-hidden="true" />
                    Teléfono
                  </label>
                  <div className="client-auth-input-wrap" style={{ overflow: "hidden" }}>
                    <PhoneInput
                      id="reg-phone"
                      name="phone"
                      required
                      placeholder="Ingresa tu teléfono"
                      value={regForm.phone}
                      onChange={handleRegChange}
                    />
                  </div>
                </div>

                <div className="client-auth-field">
                  <label htmlFor="reg-email">
                    <i className="fa-solid fa-envelope" aria-hidden="true" />
                    Correo electrónico
                  </label>
                  <div className="client-auth-input-wrap">
                    <i className="fa-solid fa-envelope" aria-hidden="true" />
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="Ingresa tu correo electrónico"
                      value={regForm.email}
                      onChange={handleRegChange}
                    />
                  </div>
                </div>

                <div className="client-auth-field">
                  <label htmlFor="reg-password">
                    <i className="fa-solid fa-lock" aria-hidden="true" />
                    Contraseña
                  </label>
                  <div className="client-auth-input-wrap">
                    <i className="fa-solid fa-lock" aria-hidden="true" />
                    <input
                      id="reg-password"
                      name="password"
                      type={showRegPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      placeholder="Crea una contraseña"
                      value={regForm.password}
                      onChange={handleRegChange}
                    />
                    <button
                      type="button"
                      className="client-auth-eye"
                      aria-label={showRegPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      aria-pressed={showRegPassword}
                      onClick={() => setShowRegPassword((prev) => !prev)}
                    >
                      <i className={`fa-solid ${showRegPassword ? "fa-eye" : "fa-eye-slash"}`} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <button type="submit" className="client-auth-submit" disabled={regLoading}>
                  <span>{regLoading ? "Registrando…" : "Registrarme"}</span>
                  <i className={`fa-solid ${regLoading ? "fa-spinner fa-spin" : "fa-arrow-right"}`} aria-hidden="true" />
                </button>
              </form>

              <p className="client-auth-tyc">
                Al registrarte indicas que estás aceptando nuestros términos y condiciones y política de tratamiento de datos.
              </p>

              <div className="client-auth-foot">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <span>¿Ya tienes una cuenta?</span>
                <button type="button" onClick={() => setActiveTab("login")}>
                  Inicia sesión
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
};
