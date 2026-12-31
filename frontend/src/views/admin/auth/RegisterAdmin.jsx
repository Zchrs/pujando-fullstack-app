import { useState } from "react";
import { initialForm, useForm } from "../../../hooks/useForm";
import { useValidations } from "../../../hooks/useValidations";

export const RegisterAdmin = () => {
  const { formRefs, validateForm } = useValidations();
  const { form, handleChange, handleBlur, handleSubmitsAdmin } = useForm(initialForm, validateForm);
  const [showPass, setShowPass] = useState(false);

  return (
    <div className="authadmin">
      <form className="admin-login-form" onSubmit={(e) => { e.preventDefault(); handleSubmitsAdmin(e); }}>
        <div className="client-auth-reg-grid">
          <div className="admin-login-field">
            <label htmlFor="reg-fullname">
              <i className="fa-solid fa-user" aria-hidden="true" />
              Nombre completo
            </label>
            <div className="admin-login-input-wrap">
              <i className="fa-solid fa-user" aria-hidden="true" />
              <input
                ref={formRefs.fullname}
                id="reg-fullname"
                name="fullname"
                type="text"
                autoComplete="name"
                required
                placeholder="Ingresa tu nombre completo"
                value={form.fullname}
                onChange={handleChange}
                onBlur={handleBlur}
              />
            </div>
          </div>
          <div className="admin-login-field">
            <label htmlFor="reg-email">
              <i className="fa-solid fa-envelope" aria-hidden="true" />
              Correo electrónico
            </label>
            <div className="admin-login-input-wrap">
              <i className="fa-solid fa-envelope" aria-hidden="true" />
              <input
                ref={formRefs.email}
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="Ingresa tu correo electrónico"
                value={form.email}
                onChange={handleChange}
                onBlur={handleBlur}
              />
            </div>
          </div>
        </div>

        <div className="admin-login-field">
          <label htmlFor="reg-codeAccess">
            <i className="fa-solid fa-key" aria-hidden="true" />
            Código de acceso
          </label>
          <div className="admin-login-input-wrap">
            <i className="fa-solid fa-key" aria-hidden="true" />
            <input
              ref={formRefs.codeAccess}
              id="reg-codeAccess"
              name="codeAccess"
              type="text"
              required
              placeholder="Ingresa tu código de acceso"
              value={form.codeAccess}
              onChange={handleChange}
              onBlur={handleBlur}
            />
          </div>
        </div>

        <div className="admin-login-field">
          <label htmlFor="reg-pass">
            <i className="fa-solid fa-lock" aria-hidden="true" />
            Contraseña
          </label>
          <div className="admin-login-input-wrap">
            <i className="fa-solid fa-lock" aria-hidden="true" />
            <input
              ref={formRefs.pass}
              id="reg-pass"
              name="pass"
              type={showPass ? "text" : "password"}
              autoComplete="new-password"
              required
              placeholder="Ingresa tu contraseña"
              value={form.pass}
              onChange={handleChange}
              onBlur={handleBlur}
            />
            <button
              type="button"
              className="admin-login-eye"
              aria-label={showPass ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPass}
              onClick={() => setShowPass((prev) => !prev)}
            >
              <i className={`fa-solid ${showPass ? "fa-eye" : "fa-eye-slash"}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="admin-login-submit"
          onClick={handleSubmitsAdmin}
        >
          <span>Registrarme</span>
          <i className="fa-solid fa-arrow-right" aria-hidden="true" />
        </button>
      </form>

      <div className="authadmin-tyc">
        <p>
          Al registrarte indicas que estás aceptando nuestros términos y condiciones y política de tratamiento de datos.
        </p>
      </div>
    </div>
  );
};
