
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from './Navbar.jsx';

import Bannerimg from './Bannerimg.avif';
import heroimg from './heroimg.avif';

import {
    BriefcaseBusiness,
    Building2,
    Search,
    ArrowRight,
    Users,
    ShieldCheck,
    TrendingUp,
    GraduationCap,
    Laptop,
    HeartHandshake
} from 'lucide-react';

import './Home.css';

export default function HomePage() {
    const navigate = useNavigate();
    const { hash } = useLocation();

    const [query, setQuery] = useState('');

    useEffect(() => {
        if (hash) {
            const timer = setTimeout(() => {
                document.getElementById(hash.slice(1))?.scrollIntoView({
                    behavior: 'smooth'
                });
            }, 100);

            return () => clearTimeout(timer);
        }
    }, [hash]);

    const searchJobs = (e) => {
        e.preventDefault();
       navigate(`/jobs?q=${encodeURIComponent(query.trim())}`);
    };

    const categories = [
        {
            name: 'Technology',
            icon: Laptop,
            search: 'developer',
            description: 'Development, IT and software'
        },
        {
            name: 'Design & Creative',
            icon: BriefcaseBusiness,
            search: 'design',
            description: 'UI, UX and creative roles'
        },
        {
            name: 'Business',
            icon: TrendingUp,
            search: 'business',
            description: 'Management and operations'
        },
        {
            name: 'Education',
            icon: GraduationCap,
            search: 'education',
            description: 'Teaching and learning'
        },
        {
            name: 'Marketing',
            icon: HeartHandshake,
            search: 'marketing',
            description: 'Marketing and communication'
        },
        {
            name: 'Networking',
            icon: Building2,
            search: 'network',
            description: 'Networks and infrastructure'
        }
    ];

    return (
        <div className="homePage">

            <Navbar />

            {/* HERO SECTION */}
            <header className="homeHero" id="home">
                <div className="homeHeroInner">

                    <div className="homeHeroContent">

                        <span className="homeEyebrow">
                            <span className="eyebrowDot"></span>
                            YOUR NEXT OPPORTUNITY STARTS HERE
                        </span>

                        <h1>
                            Find a career
                            <br />
                            that <span>moves you forward.</span>
                        </h1>

                        <p className="homeHeroDescription">
                            Discover opportunities, connect with great companies,
                            and take the next step toward a career you love.
                        </p>

                        <form className="homeSearchBox" onSubmit={searchJobs}>
                            <Search size={21} />

                            <input
                                type="text"
                                placeholder="Job title, company, skill or location..."
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                            />

                            <button type="submit">
                                Search Jobs
                            </button>
                        </form>

                        <div className="homePopular">
                            <span>Popular:</span>

                            {[
                                'Frontend Developer',
                                'Designer',
                                'Marketing',
                                'Networking'
                            ].map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `/jobs?q=${encodeURIComponent(item)}`
                                        )
                                    }
                                >
                                    {item}
                                </button>
                            ))}
                        </div>

                        <div className="homeHeroTrust">
                            <div className="trustAvatars">
                                <span>A</span>
                                <span>M</span>
                                <span>S</span>
                                <span>R</span>
                            </div>

                            <p>
                                <strong>Start your journey today</strong>
                                <br />
                                Find opportunities that match your skills.
                            </p>
                        </div>
                    </div>

                    {/* HERO IMAGE */}
                    <div className="homeHeroVisual">

                        <div className="heroImageMain">
                            <img
                                src={heroimg}
                                alt="Professionals collaborating at work"
                            />
                        </div>

                        <div className="heroImageLabel">
                            <span className="heroLabelIcon">
                                <TrendingUp size={21} />
                            </span>

                            <div>
                                <strong>Grow your career</strong>
                                <small>One opportunity at a time</small>
                            </div>
                        </div>

                        <div className="heroFloatingCard">
                            <div className="floatingIcon">
                                <BriefcaseBusiness size={20} />
                            </div>

                            <div>
                                <strong>Explore</strong>
                                <small>New opportunities</small>
                            </div>
                        </div>

                        <div className="heroDecor heroDecorOne"></div>
                        <div className="heroDecor heroDecorTwo"></div>

                    </div>
                </div>
            </header>

            {/* STATISTICS SECTION */}
            <section className="homeStats">
                <div className="homeStatsInner">

                    <div className="homeStat">
                        <span className="statIcon">
                            <BriefcaseBusiness />
                        </span>
                        <div>
                            <strong>Opportunities</strong>
                            <small>Explore Career Options</small>
                        </div>
                    </div>

                    <div className="homeStat">
                        <span className="statIcon">
                            <Building2 />
                        </span>
                        <div>
                            <strong>Companies</strong>
                            <small>Discover Employers</small>
                        </div>
                    </div>

                    <div className="homeStat">
                        <span className="statIcon">
                            <Users />
                        </span>
                        <div>
                            <strong>Career</strong>
                            <small>For Every Ambition</small>
                        </div>
                    </div>

                    <div className="homeStat">
                        <span className="statIcon">
                            <ShieldCheck />
                        </span>
                        <div>
                            <strong>Easy</strong>
                            <small>Application Process</small>
                        </div>
                    </div>

                </div>
            </section>

            {/* CATEGORY SECTION */}
            <section className="homeSection homeCategories" id="categories">

                <div className="homeSectionHeading">
                    <div>
                        <span className="homeSectionTag">
                            EXPLORE CAREERS
                        </span>

                        <h2>
                            Explore by <span>category</span>
                        </h2>

                        <p>
                            Find the kind of work that matches your interests
                            and skills.
                        </p>
                    </div>

                    <button
                        className="homeTextLink"
                      onClick={() => navigate('/jobs')}
                    >
                        Explore all jobs
                        <ArrowRight size={17} />
                    </button>
                </div>

                <div className="categoryGrid">
                    {categories.map(({ name, icon: Icon, search, description }) => (
                        <button
                            className="categoryCard"
                            key={name}
                            onClick={() =>
                                navigate(
                                    `/jobs?q=${encodeURIComponent(search)}`
                                )
                            }
                        >
                            <span className="categoryIcon">
                                <Icon size={23} />
                            </span>

                            <strong>{name}</strong>
                            <small>{description}</small>

                            <span className="categoryArrow">
                                <ArrowRight size={17} />
                            </span>
                        </button>
                    ))}
                </div>

            </section>

            {/* CAREER BANNER */}
            <section className="homeCareerBanner" id="about">

                <div className="careerBannerImage">
                    <img
                        src={Bannerimg}
                        alt="Team collaborating in a modern workplace"
                    />
                </div>

                <div className="careerBannerContent">

                    <span className="homeSectionTag">
                        YOUR CAREER, YOUR FUTURE
                    </span>

                    <h2>
                        Every great career starts with one opportunity.
                    </h2>

                    <p>
                        Whether you're beginning your career or looking for
                        your next challenge, discover opportunities and
                        connect with companies that value your potential.
                    </p>

                    <button onClick={() => navigate('/jobs')}>
                        Find your opportunity
                        <ArrowRight size={17} />
                    </button>

                </div>
            </section>

            {/* FOOTER */}
            <footer className="homeFooter">

                <div className="homeFooterMain">

                    <div className="footerBrand">
                        <button
                            className="homeLogo"
                            onClick={() => navigate('/')}
                        >
                            <span className="homeLogoIcon">
                                <BriefcaseBusiness size={23} />
                            </span>

                            <span>Online Job Portal</span>
                        </button>

                        <p>
                            Connecting people with opportunities and helping
                            careers move forward.
                        </p>
                    </div>

                    <div className="footerColumn">
                        <h4>Explore</h4>

                        <button onClick={() => navigate('/findjobs')}>
                            Find Jobs
                        </button>

                        <button onClick={() => navigate('/#categories')}>
                            Job Categories
                        </button>

                        <button onClick={() => navigate('/companies')}>
                            Companies
                        </button>
                    </div>

                    <div className="footerColumn">
                        <h4>For Job Seekers</h4>

                        <button onClick={() => navigate('/login')}>
                            Create Account
                        </button>

                        <button onClick={() => navigate('/findjobs')}>
                            Browse Jobs
                        </button>

                        <button onClick={() => navigate('/login')}>
                            Login
                        </button>
                    </div>

                    <div className="footerColumn">
                        <h4>For Employers</h4>

                        <button onClick={() => navigate('/login')}>
                            Employer Login
                        </button>

                        <button onClick={() => navigate('/login')}>
                            Join Our Platform
                        </button>
                    </div>

                </div>

                <div className="homeFooterBottom">
                    <p>
                        © {new Date().getFullYear()} Online Job Portal System.
                        All rights reserved.
                    </p>

                    <span>
                        Built to connect talent with opportunity.
                    </span>
                </div>

            </footer>
        </div>
    );
}
