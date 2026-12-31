import styled from "styled-components"
import { RecoveryPasswordRouterAdvisor } from "../router/AppRouter"
import { getImg } from "../../globalActions"
import { Link } from "react-router-dom"


export const HomeRecovery = () => {
  return (
    <RecoveryHome>
      <Link className="back" to={"/admin/auth/login"}>Volver a login</Link>
        <div className="recovery">
            <div className="recovery-logo">
                <img src={getImg('svg', 'logo', 'svg')} alt="logo" />
            </div>
            <RecoveryPasswordRouterAdvisor />
        </div>
    </RecoveryHome>
  )
}

const RecoveryHome = styled.div`
display: grid;
width: 100%;
height: 100%;
min-height: 100vh;
max-width: 1920px;
place-items: center;
background:
  radial-gradient(1100px 520px at 85% -5%, rgba(255, 193, 7, 0.07), transparent 60%),
  linear-gradient(180deg, #0D0F12 0%, #14161A 100%);
margin: auto;
color: #EDEDEF;
    @media (max-width: 860px) {
      padding: 0 12px;
    }
.recovery{
    display: grid;
    border-radius: 16px;
    width: 40%;
    height: fit-content;
    background: #181B20;
    border: 1px solid #2A2E37;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
    align-items: start;
    gap: 25px;
    padding: 70px 100px;
    @media (max-width: 480px) {
      width: 100%;
      padding: 30px 10px;
    }

    &-logo{
    display: grid;
    width: 50%;
    height: fit-content;
    margin  : auto;
    img{
      width: 100%;
    }
  }
}
.back{
  position: absolute;
  top: 10px;
  left: 10px;
  color: #9CA3AF;
  font-size: 14px;
  text-decoration: none;

  &:hover {
    color: #FFC107;
  }
}
`