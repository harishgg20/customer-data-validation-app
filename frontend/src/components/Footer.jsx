import React from 'react';

const Footer = () => {
  const techs = ['Python', 'FastAPI', 'Firebase', 'React'];

  return (
    <footer className="h-[48px] bg-white border-t-0.5 border-borderBeige flex flex-col justify-center items-center px-6">
      <div className="flex items-center gap-4 text-xs text-slate-400">
        <span>Built by Harish Gouda</span>
        <div className="flex gap-2">
          {techs.map((tech) => (
            <span
              key={tech}
              className="px-1.5 py-0.5 rounded-full border-0.5 border-borderBeige bg-slate-50"
            >
              {tech}
            </span>
          ))}
        </div>
        <div className="flex gap-3 font-medium">
          <a href="#" className="hover:text-primary transition-colors">GitHub</a>
          <a href="#" className="hover:text-primary transition-colors">LinkedIn</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
