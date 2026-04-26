    <nav class="navbar navbar-default navbar-fixed-top">
        <div class="container-fluid">
            <div class="navbar-header">
                <div id="mobile-menu">
                    <div class="left-nav-toggle">
                        <a href="#">
                            <i class="stroke-hamburgermenu"></i>
                        </a>
                    </div>
                </div>
                <a style="color:#000" class="navbar-brand" href="index-2.html">
                    LUNA
                    <span style="color:#000" >v.1.0</span>
                </a>
            </div>
            <div id="navbar" class="navbar-collapse collapse">
                <div class="left-nav-toggle">
                    <a href="#">
                        <i class="stroke-hamburgermenu"></i>
                    </a>
                </div>
                <!--form class="navbar-form navbar-left">
                    <input type="text" class="form-control" placeholder="Search data for analysis" style="width: 175px">
                </form-->
                <?php if($pagetitle): ?>
                <form class="navbar-form navbar-left">
                    <div class="view-header">
                        <div class="header-icon">
                            <i class="pe page-header-icon <?php echo $pageicon; ?>"></i>
                        </div>
                        <div class="header-title">
                            <h4><?php echo $pagetitle; ?></h4>
                            <small><?php echo $pagetitlesmall; ?></small>
                        </div>
                    </div>
                </form>
                <?php endif; ?>
                <ul class="nav navbar-nav navbar-right">
                    <li class=" profil-link">
                        <a href="webs/luna/login.html">
                            <span class="profile-address">jperez@mail.com</span>
                            <img src="images/profile.jpg" class="img-circle" alt="">
                        </a>
                    </li>
                </ul>
            </div>
        </div>
    </nav>
