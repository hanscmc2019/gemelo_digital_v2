<?php

$active="/";
if(isset($_GET["file"])){
    $active=$_GET["file"];
}


$pagetitle="";
$pagetitlesmall="";
$pagetitleicon="";
$pageicon="";

// Pre-calcular menú para tener las variables de la página activa disponibles en nav.php
ob_start();
include "inc/aside.php";
$aside_html = ob_get_clean();

?>
<!DOCTYPE html>
<html>

<!-- Mirrored from webapplayers.com/luna_admin-v1.1/index.html by HTTrack Website Copier/3.x [XR&CO'2014], Wed, 10 Aug 2016 14:23:15 GMT -->
<?php include "inc/head.php"?>
<body>

<?php include "assets/jscomControlMaster/controls.html"?>
    

<!-- Wrapper-->
<div class="wrapper">

    <!-- Header-->
    <!-- End header-->
    <?php include "inc/nav.php"?>
    <!-- Navigation-->
    <?php echo $aside_html; ?>

    <!-- End navigation-->


    <!-- Main content-->
    <section class="content">
            <div class="container-fluid" >
            <?php
                $active="";
                if(isset($_GET["file"])){
                    $active=$_GET["file"];
                    
                    // Create a stream
                    $opts = [
                        'http' => [
                            'method' => "GET",
                            'header' => "Accept-language: es\r\n" .
                                        "Cookie: foo=bar",
                        ]
                    ];
                    $context = stream_context_create($opts);

                    echo file_get_contents('http://pages:8080/pages/'.$active.'.html', false, $context);
                }
            ?>
            </div>
    </section>
    <!-- End main content-->

</div>
<!-- End wrapper-->

<!-- Vendor scripts -->
<?php include "inc/scripts.php"?>

<script>
/*********************************************
 * 
 * 
 * 
 */
<?php 
#include "assets/jscomControlMaster/generales.js" 
?>
/*********************************************
 * 
 * 
 * 
 */
<?php 
 #include "assets/jscomControlMaster/comControlMaster.js"
 ?>
/*********************************************
 * 
 * 
 * 
 */

</script>

</body>


<!-- Mirrored from webapplayers.com/luna_admin-v1.1/index.html by HTTrack Website Copier/3.x [XR&CO'2014], Wed, 10 Aug 2016 14:23:15 GMT -->
</html>