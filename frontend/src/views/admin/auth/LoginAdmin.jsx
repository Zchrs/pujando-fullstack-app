import { useState } from "react";
import "@fortawesome/fontawesome-free/css/all.min.css";
import { getImg } from "../../../../globalActions";
import { useForm, initialForm } from "../../../hooks/useForm";
import { useValidations } from "../../../hooks/useValidations";
import { RegisterAdmin } from "./RegisterAdmin";
import "./loginAdmin.scss";


export const LoginAdmin = () => {
  const { formRefs, validateForm } = useValidations();
  const { form, handleChange, handleBlur, handleLoginAdmin } = useForm(initialForm, validateForm);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("login");

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password || submitting) return;
    setSubmitting(true);
    try {
      await handleLoginAdmin(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="admin-login">
      <div className="admin-login-container">
        <section className="admin-login-showcase" aria-label="Presentación de Pujando.com">
          <div className="admin-login-brand">
          </div>

          <div className="admin-login-copy">
            <h1>
              Acceso
              <span className="admin-login-highlight"> administrativo</span>
            </h1>
            <p>Administra, gestiona y haz crecer nuestra comunidad.</p>
            <div className="admin-login-rule" aria-hidden="true" />
          </div>

          <div className="admin-login-stage">
            <div className="admin-login-gavel-wrap">
              <img src={getImg("png", "martillo", "png")} alt="Martillo de subastas de Pujando.com" />
            </div>
            {/* <div className="admin-login-categories" aria-hidden="true">
              {CATEGORIES.map((cat) => (
                <div className="admin-login-cat-tile" key={cat.label} title={cat.label}>
                  <i className={`fa-solid ${cat.icon}`} />
                </div>
              ))}
            </div> */}
          </div>
        </section>

        <section className="admin-login-card" aria-label="Acceso Administrativo">
          <div className="admin-login-card-head">
            {/* <div className="admin-login-shield" aria-hidden="true">
              <i className="fa-solid fa-user-shield" />
            </div> */}
          </div>

          <div className="admin-login-tabs" role="tablist" aria-label="Acceso administrativo">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "login"}
              className={`admin-login-tab${activeTab === "login" ? " active" : ""}`}
              onClick={() => setActiveTab("login")}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "register"}
              className={`admin-login-tab${activeTab === "register" ? " active" : ""}`}
              onClick={() => setActiveTab("register")}
            >
              Registro
            </button>
          </div>

          {activeTab === "login" ? (
          <form className="admin-login-form" onSubmit={onSubmit}>
            <div className="admin-login-field">
              <label htmlFor="email">
                <i className="fa-solid fa-user" aria-hidden="true" />
                Usuario o correo electrónico
              </label>
              <div className="admin-login-input-wrap">
                <i className="fa-solid fa-user" aria-hidden="true" />
                <input
                  ref={formRefs.email}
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
            </div>

            <div className="admin-login-field">
              <label htmlFor="password">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                Contraseña
              </label>
              <div className="admin-login-input-wrap">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <input
                  ref={formRefs.password}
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
                  className="admin-login-eye"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <i className={`fa-solid ${showPassword ? "fa-eye" : "fa-eye-slash"}`} aria-hidden="true" />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="admin-login-submit"
              disabled={submitting}
            >
              <span>{submitting ? "Ingresando..." : "Iniciar sesión"}</span>
              <i className={`fa-solid ${submitting ? "fa-spinner fa-spin" : "fa-arrow-right"}`} aria-hidden="true" />
            </button>
          </form>
          ) : (
            <div className="admin-login-register">
              <RegisterAdmin />
            </div>
          )}

          <div className="admin-login-card-foot">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" />
            <span>Acceso seguro y autorizado</span>
          </div>
        </section>
      </div>
    </main>
  );
};
