/* eslint-disable no-debugger */
import styled from "styled-components"
import { getImg } from "../../globalActions"
import { Link, useParams } from "react-router-dom"
import { useEffect, useState } from "react";
import { NotFound } from "./NotFound";

async function readJson(response) {
  const text = await response.text();
  try { return JSON.parse(text); }
  catch { throw new Error(response.ok ? "La respuesta del servidor no es válida." : `El servidor respondió con error (${response.status}).`); }
}


// export const VerifyCode = () => {
//     const { userId } = useParams(); // Asegúrate de tener una ruta como /verify/:userId
//     const [token, setToken] = useState(null);
   
//     const [loading, setLoading] = useState(true);
  
//     useEffect(() => {
//       const fetchToken = async () => {
//         try {
//           const res = await fetch(`${import.meta.env.VITE_APP_API_CLIENTS_GET_TOKEN__URL}/${userId}`);
//           const data = await res.json();
//           console.log(data)
//           if (data.token) {
//             setToken(data.token);
//           }
//         } catch (error) {
//           console.error("Error al obtener el token:", error);
//         } finally {
//           setLoading(false);
//         }
//       };


  
//       if (userId) fetchToken();
//     }, [userId]);
  
//     return (
//       <CodeVerify>
//         <div className="verify">
//         {token ? <div className="container">
//           <img className="container-logo" src={getImg("svg", "logo", "svg")} alt="logo" />
//           <h2>Confirma tu correo electrónico</h2>
  
//           <BaseButton 
//             classs={"button full-secondary"} 
//             width={"100%"}
//             height={"50px"}
//             textLabel={true} 
//             label={"Click para confirmar tu correo"} 
//             handleClick={() => {
//               if (token) window.location.href = `${import.meta.env.VITE_APP_API_CLIENTS_VERIFY_URL}/${token}`;
//             }}
//           />
  
//           <p>O</p>
//           <p>Copia y pega este link en tu navegador</p>
//           <strong>{token ? `${import.meta.env.VITE_APP_API_CLIENTS_VERIFY_URL}/${token}` : "Cargando..."}</strong>
          
//           <p>O</p>
//           <p>Haz clic en el siguiente enlace</p>
//           {token&& (
//             <Link to={`${import.meta.env.VITE_APP_API_CLIENTS_VERIFY_URL}/${token}`}>
//               Confirmar Correo
//             </Link>
//           )}
  
//           <strong>{loading ? "Cargando..." : ""}</strong>
          
//         </div> : <div className="notfound"><NotFound/></div> } 
//         </div>
//       </CodeVerify>
//     );
//   };

export const VerifyCode = () => {
  const { userId, token: urlToken } = useParams();
  const [token, setToken] = useState(urlToken || null);
  const [loading, setLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [apiResponse, setApiResponse] = useState(null); // Nuevo estado para la respuesta

  const apiBase = (
    import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api"
  ).replace(/\/$/, "");
  const verifyUrlBase =
    import.meta.env.VITE_APP_API_CLIENTS_VERIFY_URL ||
    `${apiBase}/users/auth/account/verify/email`;
  const getTokenUrlBase =
    import.meta.env.VITE_APP_API_CLIENTS_GET_TOKEN__URL ||
    `${apiBase}/users/auth/get-verification-token`;
  const verifyStatusUrlBase =
    import.meta.env.VITE_APP_API_CLIENTS_VERIFY_STATUS_URL ||
    `${apiBase}/users/auth/account/email/verify-status`;

  useEffect(() => {
    const fetchToken = async () => {
      try {
        let resolvedToken = urlToken || null;
        if (!resolvedToken && userId) {
          const res = await fetch(`${getTokenUrlBase}/${userId}`, { headers: { Accept: "application/json" } });
          const data = await readJson(res);
          if (data.token) {
            resolvedToken = data.token;
          }
        }

        if (resolvedToken) {
          setToken(resolvedToken);
        }

        if (userId) {
          const verifyRes = await fetch(`${verifyStatusUrlBase}/${userId}`, { headers: { Accept: "application/json" } });
          const verifyData = await readJson(verifyRes);
          if (verifyData.isVerified) {
            setVerificationStatus(true);
            setApiResponse({
              success: true,
              message: 'El correo ya está verificado'
            });
          }
        }
      } catch (error) {
        console.error("Error al obtener el token:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchToken();
  }, [userId, urlToken, getTokenUrlBase, verifyStatusUrlBase]);

  const handleVerify = async () => {
    if (!token) return;
    
    setLoading(true);
    try {
      let response = await fetch(`${verifyUrlBase}/${encodeURIComponent(token)}`, {
        method: 'GET', headers: { Accept: "application/json" }
      });
      if (response.status === 404) {
        response = await fetch(`${apiBase}/users/auth/verify/${encodeURIComponent(token)}`, {
          method: "GET", headers: { Accept: "application/json" }
        });
      }
      const data = await readJson(response);
      
      const result = { ...data, success: data.success ?? response.ok };
      setApiResponse(result);
      setVerificationStatus(result.success);
      
      if (!response.ok) {
        throw new Error(data.error || 'Error al verificar el correo');
      }
    } catch (error) {
      console.error("Error al verificar:", error);
      setApiResponse({ success: false, message: error.message.includes("JSON")
        ? "El servidor no pudo completar la verificación. Recarga e inténtalo de nuevo."
        : error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <CodeVerify>
      <div className="verify">
          <div className="container">
            <img className="container-logo" src={getImg("svg", "logo", "svg")} alt="logo" />
            <div className="verify-mark" aria-hidden="true">{loading ? "…" : apiResponse?.success ? "✓" : "✉"}</div>
            <span className="verify-eyebrow">PUJANDO · CUENTA</span>
            <h1>{loading ? "Verificando tu correo" : apiResponse?.success ? "Correo confirmado" : "Confirma tu correo electrónico"}</h1>
            <p className="verify-copy">{loading ? "Estamos comprobando el enlace de confirmación." : apiResponse?.message || "Confirma tu dirección para activar tu cuenta y comenzar a pujar."}</p>
            {apiResponse?.success ? <Link to="/client/login" className="verify-primary">Ir al inicio de sesión</Link> : token ? <button className="verify-primary" type="button" onClick={handleVerify} disabled={loading}>
              {loading ? "Confirmando…" : "Confirmar correo"}
            </button> : <p className="verify-error">No encontramos un enlace válido. Solicita un nuevo correo de confirmación.</p>}
            {apiResponse && !apiResponse.success && <p className="verify-error" role="alert">{apiResponse.message}</p>}
            <Link className="verify-back" to="/">Volver al inicio</Link>
          </div>
      </div>
    </CodeVerify>
  );
};

const CodeVerify = styled.div`
    display: grid;
    width: 100%;
    height: 100%;
    min-height: 100vh;
    margin: 0;
    padding: 0;


    background: radial-gradient(circle at 15% 15%, #433405 0, transparent 32%), #101216;
    .verify { display: grid; width: 100%; min-height: 100vh; box-sizing: border-box; place-items: center; padding: 24px; }
    .container { display: grid; justify-items: center; text-align: center; gap: 16px; width: min(100%, 460px); box-sizing: border-box; padding: 38px 34px; color: #f5f5f7; background: #1a1c22; border: 1px solid #30333b; border-top: 3px solid #ffc107; border-radius: 20px; box-shadow: 0 20px 70px #0006; }
    .container-logo { width: 150px; max-width: 55%; height: auto; margin: 0 auto 4px; }
    .verify-mark { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; background: #ffc107; color: #17191e; font-size: 27px; font-weight: 800; }
    .verify-eyebrow { font-size: 11px; letter-spacing: .14em; font-weight: 700; color: #a9abb2; }
    .container h1 { margin: 0; font-size: clamp(22px, 5vw, 28px); line-height: 1.2; }
    .verify-copy { max-width: 360px; color: #c0c2c9; line-height: 1.55; margin: 0; overflow-wrap: anywhere; }
    .verify-primary { display: inline-flex; justify-content: center; align-items: center; min-height: 46px; box-sizing: border-box; padding: 0 22px; border: 0; border-radius: 10px; background: #ffc107; color: #17191e; font: inherit; font-weight: 750; text-decoration: none; cursor: pointer; }
    .verify-primary:disabled { opacity: .65; cursor: wait; }
    .verify-back { color: #d4d5d9; font-size: 14px; }
    .verify-error { color: #ffb4b4; margin: 0; line-height: 1.5; }
    @media (max-width: 480px) { .verify { padding: 16px; } .container { padding: 30px 22px; } }
    .notfound{
        padding: 0;
        display: grid;
        color: #F5F5F7;
        width: 100%;
        height: 100%;
        min-height: 100vh;
        background: var(--bg-primary);
        place-content: center;
        text-align: center;
        h1{
            font-size: 30rem;
            font-weight: 700;
        }

    }
    .success{
      font-size : 2.2rem;
      a{
        font-size : 1.5rem;
      }
    }
`
