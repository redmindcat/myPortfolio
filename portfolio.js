//const siteNav = document.getElementById('header');
let currentSectionId = 'main';
let suppressMascot = false;
let pendingMascotTargetId = null;
let mainVisible = true;





// Top button scroll-to-top
try {
	const topBtn = document.getElementById('topBtn');
    if(topBtn){
		topBtn.addEventListener('click', () => {
			clickEffect();
			suppressMascot = true;
			pendingMascotTargetId = 'main';
			mainVisible = true;
			const sectionMascot = document.getElementById('sectionMascot');
			if(sectionMascot) sectionMascot.classList.remove('visible');
			topBtn.classList.remove('visible');
			window.scrollTo({ top: 0, behavior: 'smooth' });
			setTimeout(() => {
				if(pendingMascotTargetId === 'main'){
					suppressMascot = false;
					pendingMascotTargetId = null;
				}
			}, 1000);
		});
    }
} catch(err) { console.error('top button setup failed', err); }


// resize
try {
	let resizeRAF = null;
	let lastWidth = window.innerWidth;
	window.addEventListener('resize', () => {
		if(window.innerWidth === lastWidth) return;
		lastWidth = window.innerWidth;
		if(resizeRAF) return;
		resizeRAF = requestAnimationFrame(() => {
			resizeRAF = null;
			const section = document.getElementById(currentSectionId);
			if(section){
				const targetTop = section.getBoundingClientRect().top + window.pageYOffset;
				window.scrollTo({ top: targetTop, behavior: 'instant' });
			}
		});
	});
} catch(err) { console.error('resize realign setup failed', err); }

	

// Card-grid slide progress bar (mobile card slider)
try {
	document.querySelectorAll('.card-grid').forEach(grid => {
		const track = grid.nextElementSibling;
		if (!track || !track.classList.contains('card-progress')) return;
		const thumb = track.querySelector('.card-progress-bar');

		let isGridDragging = false;
		let isTrackDragging = false;
		let startX = 0;
		let startScrollLeft = 0;
		let isMoved = false;

		let moveHistory = [];
		let rafId = null;
		grid.addEventListener('dragstart', (e) => e.preventDefault());
		function update() {
			const maxScroll = grid.scrollWidth - grid.clientWidth;			

			if (maxScroll <= 0) {
				thumb.style.width = '100%';
				thumb.style.transform = 'translateX(0)';
				track.style.display = 'none';
				grid.style.cursor = 'default';
				return;
			}
			track.style.display = 'block';
			grid.style.cursor = 'grab';

			const visibleRatio = grid.clientWidth / grid.scrollWidth;
			const trackWidth = track.clientWidth;
			const thumbWidth = Math.max(30, visibleRatio * trackWidth);
			const maxThumbTranslate = trackWidth - thumbWidth;
			const progress = grid.scrollLeft / maxScroll;
			thumb.style.width = thumbWidth + 'px';
			thumb.style.transform = 'translateX(' + (progress * maxThumbTranslate) + 'px)';
		}
		grid.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', update);
		update();
		const stopMomentum = () => {
			if (rafId) {
				cancelAnimationFrame(rafId);
				rafId = null;
			}
		};

		// 카드 영역 마우스 / 터치 드래그 & 관성 스크롤 ---
		grid.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse' && e.button !== 0) return;
			stopMomentum();
			isGridDragging = true;
			isMoved = false;
			startX = e.clientX;
			startScrollLeft = grid.scrollLeft;

			const now = performance.now();
			moveHistory = [{ x: e.clientX, time: now }];
			grid.classList.add('dragging');
		});

		window.addEventListener('pointermove', (e) => {
			if (!isGridDragging) return;
			const walk = e.clientX - startX;
			if (Math.abs(walk) > 5) {
				isMoved = true;
			}
			grid.scrollLeft = startScrollLeft - walk;
			const now = performance.now();
			moveHistory.push({ x: e.clientX, time: now });
			while (moveHistory.length > 0 && now - moveHistory[0].time > 100) {
				moveHistory.shift();
			}
		});

		const stopGridDrag = () => {
			if (!isGridDragging) return;
			isGridDragging = false;
			grid.classList.remove('dragging');

			const now = performance.now();
			if (moveHistory.length >= 2) {
				const first = moveHistory[0];
				const last = moveHistory[moveHistory.length - 1];
				const dt = last.time - first.time;
				const dx = last.x - first.x;

				if (dt > 0 && (now - last.time) < 80) {
					const velocity = dx / dt; // px/ms
					if (Math.abs(velocity) > 0.1) {
						let currentVelocity = velocity * 18;
						const momentumLoop = () => {
							if (Math.abs(currentVelocity) < 0.1) {
								rafId = null;
								return;
							}
							grid.scrollLeft -= currentVelocity;
							currentVelocity *= 0.95; // ⭐️ 마찰 계수 (0.95: 스르륵 길게 미끄러짐)
							rafId = requestAnimationFrame(momentumLoop);
						};
						rafId = requestAnimationFrame(momentumLoop);
					}
				}
			}
		};

		window.addEventListener('pointerup', stopGridDrag);
		window.addEventListener('pointercancel', stopGridDrag);

		grid.addEventListener('click', (e) => {
			if (isMoved) {
				e.preventDefault();
				e.stopPropagation();
				isMoved = false;
			}
		}, true);

		const moveByTrack = (clientX) => {
			stopMomentum();
			const rect = track.getBoundingClientRect();
			const trackWidth = rect.width;
			const thumbWidth = thumb.offsetWidth;
			const maxScroll = grid.scrollWidth - grid.clientWidth;

			if (maxScroll <= 0) return;
			let offsetX = clientX - rect.left - (thumbWidth / 2);
			const maxOffset = trackWidth - thumbWidth;			
			offsetX = Math.max(0, Math.min(offsetX, maxOffset));
			const progress = maxOffset > 0 ? offsetX / maxOffset : 0;
			grid.scrollLeft = progress * maxScroll;
		};

		track.addEventListener('pointerdown', (e) => {
			if (e.pointerType === 'mouse' && e.button !== 0) return;
			isTrackDragging = true;
			moveByTrack(e.clientX);
		});

		window.addEventListener('pointermove', (e) => {
			if (!isTrackDragging) return;
			moveByTrack(e.clientX);
		});

		const stopTrackDrag = () => {
			isTrackDragging = false;
		};

		window.addEventListener('pointerup', stopTrackDrag);
		window.addEventListener('pointercancel', stopTrackDrag);
	});
} catch (err) {
	console.error('slide progress setup failed', err);
}







(function addDeviceClass() {
    const ua = navigator.userAgent;
    const html = document.documentElement;
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/.test(ua);

    if (isIOS) {
        html.classList.add('is-mobile', 'is-ios');
    } else if (isAndroid) {
        html.classList.add('is-mobile', 'is-android');
    } else {
        html.classList.add('is-pc');
    }
})();

function clickEffect(){
	var audio = document.querySelector("#effectAdo");
	audio.src = "./js/click.mp3";
	audio.play();
}



