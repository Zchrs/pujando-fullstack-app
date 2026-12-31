import { Link } from "react-router-dom"


const grid = {
    display: 'grid',
}

export const AuthHomeAdmin = () =>{

    return (
        <section className="authhome" style={ grid }>
          <h1>Bienvenido</h1>

          <Link to={'/admin/auth/register'}>Registrarme</Link>
          <Link to={'/admin/auth/login'}>Iniciar sesión</Link>
          <Link to={'/'}>Volver a inicio</Link>

        </section>
    )
}
