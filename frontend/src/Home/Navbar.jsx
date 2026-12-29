import React from "react";
import { Link, NavLink } from "react-router-dom";
import './Home.css';
import Logo from "../assets/Logo.jpg";

export default function Navbar() {
    return (
        <header className="public-header">
            <nav className="public-navbar">

                <Link to="/" className="public-brand">
                    <img src={Logo} alt="Online Job Portal Logo" />

                    <span>Online Job Portal System</span>
                </Link>

                <div className="public-nav-links">
                    <NavLink to="/" end>
                        Home
                    </NavLink>

                    <NavLink to="/jobs">
                        Find Jobs
                    </NavLink>

                    <NavLink to="/companies">
                        Companies
                    </NavLink>

                    <Link to="/login" className="public-login-btn">
                        Login
                    </Link>
                </div>

            </nav>
        </header>
    );
}
